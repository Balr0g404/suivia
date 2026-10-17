import { getOcrModelUrls } from '../assets';
import type {
    Box,
    OcrItem,
    Size,
    Stage,
    WorkerRequest,
    WorkerResponse,
} from './types';

export class OcrError extends Error {
    constructor(
        readonly code: 'wasm' | 'model' | 'cancelled' | 'other',
        message: string,
    ) {
        super(message);
    }
}

export type ReadOptions = {
    onProgress?: (ratio: number, stage: Stage) => void;
    signal?: AbortSignal;
    /** Only read this part of the photo, at full resolution. */
    region?: Box;
    /** Keep the worker (and the loaded models) alive after the reading. Off by default: phones need the memory back. */
    keepAlive?: boolean;
    createWorker?: () => Worker;
};

let shared: Worker | null = null;
/** Readings waiting on the shared worker: terminating it must not leave them hanging. */
const pending = new Set<() => void>();
let counter = 0;

const defaultWorker = () =>
    new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });

/** Frees the worker and everything it loaded. */
export function disposeEngine(): void {
    for (const abandon of pending) abandon();
    shared?.terminate();
    shared = null;
}

/**
 * Reads the text lines of a photo in a Web Worker (PaddleOCR through onnxruntime-web). The photo never
 * leaves the browser; the page stays responsive and the reading can be cancelled with the signal.
 */
export function readLabel(
    image: Blob,
    options: ReadOptions = {},
): Promise<{ items: OcrItem[]; size: Size }> {
    shared ??= (options.createWorker ?? defaultWorker)();
    const worker = shared;
    const id = ++counter;

    return new Promise((resolve, reject) => {
        const abandon = () => {
            worker.removeEventListener('message', onMessage);
            worker.removeEventListener('error', onError);
            options.signal?.removeEventListener('abort', onAbort);
            pending.delete(abandon);
            reject(new OcrError('cancelled', 'Lecture annulée'));
        };
        pending.add(abandon);
        const finish = (settle: () => void) => {
            pending.delete(abandon);
            worker.removeEventListener('message', onMessage);
            worker.removeEventListener('error', onError);
            options.signal?.removeEventListener('abort', onAbort);
            if (!options.keepAlive) disposeEngine();
            settle();
        };
        const onMessage = ({ data }: MessageEvent<WorkerResponse>) => {
            if (data.id !== id) return;

            if (data.type === 'progress') {
                const weights = {
                    load: [0, 0.15],
                    detect: [0.15, 0.35],
                    recognize: [0.35, 1],
                } as const;
                const [from, to] = weights[data.stage];
                options.onProgress?.(
                    from + (to - from) * data.ratio,
                    data.stage,
                );
            } else if (data.type === 'done') {
                finish(() => resolve({ items: data.items, size: data.size }));
            } else {
                finish(() => reject(new OcrError(data.code, data.message)));
            }
        };
        const onError = (event: ErrorEvent) =>
            finish(() => reject(new OcrError('other', event.message)));
        const onAbort = () => {
            worker.postMessage({ type: 'cancel', id } satisfies WorkerRequest);
            finish(() => reject(new OcrError('cancelled', 'Lecture annulée')));
        };

        worker.addEventListener('message', onMessage);
        worker.addEventListener('error', onError);

        if (options.signal?.aborted) return onAbort();
        options.signal?.addEventListener('abort', onAbort);

        worker.postMessage({
            type: 'read',
            id,
            image,
            region: options.region,
            urls: getOcrModelUrls(),
        } satisfies WorkerRequest);
    });
}
