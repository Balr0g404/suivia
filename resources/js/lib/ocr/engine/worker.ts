/// <reference lib="webworker" />
import { Cancelled, EngineUnavailable, read } from './pipeline';
import type { WorkerRequest, WorkerResponse } from './types';

const cancelled = new Set<number>();
const post = (message: WorkerResponse) => self.postMessage(message);

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
    if (data.type === 'cancel') {
        cancelled.add(data.id);

        return;
    }

    const { id } = data;

    try {
        const result = await read(
            data.image,
            data.urls,
            data.region,
            (stage, ratio) => post({ type: 'progress', id, stage, ratio }),
            () => cancelled.has(id),
        );
        post({ type: 'done', id, ...result });
    } catch (error) {
        post({
            type: 'error',
            id,
            code:
                error instanceof Cancelled
                    ? 'cancelled'
                    : error instanceof EngineUnavailable
                      ? error.code
                      : 'other',
            message: error instanceof Error ? error.message : String(error),
        });
    } finally {
        cancelled.delete(id);
    }
};
