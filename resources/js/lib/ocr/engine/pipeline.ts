import * as ort from 'onnxruntime-web/wasm';
import { boxesFromProbabilityMap, detectionInputSize } from './detect';
import {
    buildDictionary,
    decodeCtc,
    recognitionWidth,
} from './recognize-lines';
import type { Box, ModelUrls, OcrItem, Size, Stage } from './types';

/** Thrown when the caller cancelled the reading. */
export class Cancelled extends Error {}

/** Thrown when WebAssembly or a model file is not available. */
export class EngineUnavailable extends Error {
    constructor(
        readonly code: 'wasm' | 'model',
        message: string,
    ) {
        super(message);
    }
}

type Loaded = {
    key: string;
    det: ort.InferenceSession;
    rec: ort.InferenceSession;
    dictionary: string[];
};

let loaded: Loaded | null = null;

const DET_MEAN = [0.485, 0.456, 0.406];
const DET_STD = [0.229, 0.224, 0.225];

async function fetchBytes(url: string): Promise<ArrayBuffer> {
    const response = await fetch(url);

    if (!response.ok) {
        throw new EngineUnavailable('model', `${url} : ${response.status}`);
    }

    return response.arrayBuffer();
}

export async function load(
    urls: ModelUrls,
    progress: (stage: Stage, ratio: number) => void,
): Promise<Loaded> {
    const key = `${urls.det}|${urls.rec}`;

    if (loaded?.key === key) return loaded;

    if (typeof WebAssembly === 'undefined') {
        throw new EngineUnavailable('wasm', 'WebAssembly indisponible');
    }

    ort.env.wasm.wasmPaths = urls.ortBase;
    ort.env.wasm.numThreads = 1;

    progress('load', 0);
    const [detBytes, recBytes, dictText] = await Promise.all([
        fetchBytes(urls.det),
        fetchBytes(urls.rec),
        fetch(urls.dict).then((response) => {
            if (!response.ok) throw new EngineUnavailable('model', urls.dict);

            return response.text();
        }),
    ]);
    progress('load', 0.6);

    try {
        const options = { executionProviders: ['wasm'] };
        const det = await ort.InferenceSession.create(
            new Uint8Array(detBytes),
            options,
        );
        const rec = await ort.InferenceSession.create(
            new Uint8Array(recBytes),
            options,
        );
        loaded = { key, det, rec, dictionary: buildDictionary(dictText) };
    } catch (error) {
        throw new EngineUnavailable('wasm', String(error));
    }
    progress('load', 1);

    return loaded;
}

/** Channels in BGR order, as PaddleOCR expects. */
function tensorOf(
    canvas: OffscreenCanvas,
    mean: number[],
    std: number[],
): ort.Tensor {
    const { width, height } = canvas;
    const data = (
        canvas.getContext('2d') as OffscreenCanvasRenderingContext2D
    ).getImageData(0, 0, width, height).data;
    const out = new Float32Array(3 * width * height);
    const order = [2, 1, 0];

    for (let i = 0; i < width * height; i++) {
        for (let c = 0; c < 3; c++) {
            out[c * width * height + i] =
                (data[i * 4 + order[c]] / 255 - mean[c]) / std[c];
        }
    }

    return new ort.Tensor('float32', out, [1, 3, height, width]);
}

function crop(
    bitmap: ImageBitmap,
    box: Box,
    width: number,
    height: number,
): OffscreenCanvas {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d', {
        willReadFrequently: true,
    }) as OffscreenCanvasRenderingContext2D;
    context.imageSmoothingQuality = 'high';
    context.drawImage(
        bitmap,
        box.x0,
        box.y0,
        box.x1 - box.x0,
        box.y1 - box.y0,
        0,
        0,
        width,
        height,
    );

    return canvas;
}

export async function read(
    image: Blob,
    urls: ModelUrls,
    region: Box | undefined,
    emit: (stage: Stage, ratio: number) => void,
    cancelled: () => boolean,
): Promise<{ items: OcrItem[]; size: Size }> {
    const engine = await load(urls, emit);
    const bitmap = await createImageBitmap(image);

    try {
        const size = { width: bitmap.width, height: bitmap.height };
        const origin: Box = region
            ? {
                  x0: Math.max(0, Math.min(region.x0, size.width - 32)),
                  y0: Math.max(0, Math.min(region.y0, size.height - 32)),
                  x1: Math.min(size.width, Math.max(region.x1, region.x0 + 32)),
                  y1: Math.min(
                      size.height,
                      Math.max(region.y1, region.y0 + 32),
                  ),
              }
            : { x0: 0, y0: 0, x1: size.width, y1: size.height };
        const regionWidth = origin.x1 - origin.x0;
        const regionHeight = origin.y1 - origin.y0;

        if (cancelled()) throw new Cancelled();
        emit('detect', 0);
        const input = detectionInputSize(regionWidth, regionHeight);
        const detOutput = await engine.det.run({
            [engine.det.inputNames[0]]: tensorOf(
                crop(bitmap, origin, input.width, input.height),
                DET_MEAN,
                DET_STD,
            ),
        });
        const map = detOutput[engine.det.outputNames[0]];
        const [, , mapHeight, mapWidth] = map.dims as number[];
        emit('detect', 1);

        const boxes = boxesFromProbabilityMap(
            map.data as Float32Array,
            mapWidth,
            mapHeight,
        )
            .map((box) => ({
                x0: origin.x0 + (box.x0 * regionWidth) / mapWidth,
                y0: origin.y0 + (box.y0 * regionHeight) / mapHeight,
                x1: origin.x0 + (box.x1 * regionWidth) / mapWidth,
                y1: origin.y0 + (box.y1 * regionHeight) / mapHeight,
            }))
            .filter((box) => box.x1 - box.x0 >= 4 && box.y1 - box.y0 >= 4)
            .sort((a, b) => a.y0 - b.y0);

        const items: OcrItem[] = [];

        for (const [index, box] of boxes.entries()) {
            if (cancelled()) throw new Cancelled();

            const width = recognitionWidth(box.x1 - box.x0, box.y1 - box.y0);
            const output = await engine.rec.run({
                [engine.rec.inputNames[0]]: tensorOf(
                    crop(bitmap, box, width, 48),
                    [0.5, 0.5, 0.5],
                    [0.5, 0.5, 0.5],
                ),
            });
            const logits = output[engine.rec.outputNames[0]];
            const [, steps, classes] = logits.dims as number[];
            const { text, confidence } = decodeCtc(
                logits.data as Float32Array,
                steps,
                classes,
                engine.dictionary,
            );

            if (text.trim() !== '') items.push({ text, box, confidence });
            emit('recognize', (index + 1) / boxes.length);
        }

        return { items, size };
    } finally {
        bitmap.close();
    }
}
