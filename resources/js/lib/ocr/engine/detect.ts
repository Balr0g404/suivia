import type { Box, Size } from './types';

/** Input size of the detector: the long side capped at `limit`, both sides multiples of 32. */
export function detectionInputSize(
    width: number,
    height: number,
    limit = 2560,
): Size {
    const scale = Math.min(1, limit / Math.max(width, height));
    const round = (value: number) =>
        Math.max(32, Math.round((value * scale) / 32) * 32);

    return { width: round(width), height: round(height) };
}

type Options = {
    threshold?: number;
    unclip?: number;
    minScore?: number;
    minArea?: number;
};

/**
 * Turns the detector's probability map into one box per text region (connected components above the
 * threshold), grown by the usual "unclip" margin because the detector predicts shrunk text kernels.
 * Boxes are in map pixels, x1/y1 exclusive, clipped to the map.
 */
export function boxesFromProbabilityMap(
    prob: Float32Array,
    width: number,
    height: number,
    options: Options = {},
): Box[] {
    const {
        threshold = 0.3,
        unclip = 1.6,
        minScore = 0.5,
        minArea = 12,
    } = options;
    const seen = new Uint8Array(width * height);
    const boxes: Box[] = [];

    for (let start = 0; start < width * height; start++) {
        if (seen[start] || prob[start] < threshold) continue;

        let x0 = width;
        let y0 = height;
        let x1 = 0;
        let y1 = 0;
        let count = 0;
        let sum = 0;
        const stack = [start];
        seen[start] = 1;

        while (stack.length > 0) {
            const p = stack.pop() as number;
            const x = p % width;
            const y = (p / width) | 0;
            count++;
            sum += prob[p];
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;

            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const nx = x + dx;
                    const ny = y + dy;
                    if (nx < 0 || ny < 0 || nx >= width || ny >= height)
                        continue;
                    const q = ny * width + nx;
                    if (!seen[q] && prob[q] >= threshold) {
                        seen[q] = 1;
                        stack.push(q);
                    }
                }
            }
        }

        const boxWidth = x1 - x0 + 1;
        const boxHeight = y1 - y0 + 1;

        if (
            count < minArea ||
            sum / count < minScore ||
            Math.min(boxWidth, boxHeight) < 4
        )
            continue;

        const margin =
            (boxWidth * boxHeight * unclip) / (2 * (boxWidth + boxHeight));
        boxes.push({
            x0: Math.max(0, x0 - margin),
            y0: Math.max(0, y0 - margin),
            x1: Math.min(width, x1 + 1 + margin),
            y1: Math.min(height, y1 + 1 + margin),
        });
    }

    return boxes;
}
