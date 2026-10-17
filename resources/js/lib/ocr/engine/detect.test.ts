import { describe, expect, it } from 'vite-plus/test';
import { boxesFromProbabilityMap, detectionInputSize } from './detect';

/** A probability map with filled rectangles (inclusive pixel bounds) at 0.9 on a 0 background. */
function map(
    width: number,
    height: number,
    rects: [number, number, number, number][],
) {
    const prob = new Float32Array(width * height);

    for (const [x0, y0, x1, y1] of rects) {
        for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) prob[y * width + x] = 0.9;
        }
    }

    return prob;
}

describe('boxesFromProbabilityMap', () => {
    it('finds one box per text region, grown by the unclip margin', () => {
        const boxes = boxesFromProbabilityMap(
            map(100, 60, [
                [10, 10, 49, 19],
                [10, 30, 79, 39],
            ]),
            100,
            60,
        );

        expect(boxes).toHaveLength(2);
        const [first, second] = boxes.sort((a, b) => a.y0 - b.y0);

        expect(first.x0).toBeLessThan(10);
        expect(first.x1).toBeGreaterThan(49);
        expect(first.y0).toBeLessThan(10);
        expect(first.y1).toBeGreaterThan(19);
        expect(second.x1).toBeGreaterThan(79);
    });

    it('ignores a speck and a weak region', () => {
        const prob = map(60, 40, [[5, 5, 6, 6]]);
        for (let y = 20; y <= 30; y++)
            for (let x = 10; x <= 50; x++) prob[y * 60 + x] = 0.35;

        expect(boxesFromProbabilityMap(prob, 60, 40)).toEqual([]);
    });

    it('keeps two lines separated by a one pixel gap apart', () => {
        const boxes = boxesFromProbabilityMap(
            map(80, 40, [
                [5, 5, 70, 14],
                [5, 16, 70, 25],
            ]),
            80,
            40,
        );

        expect(boxes).toHaveLength(2);
    });

    it('stays inside the map', () => {
        const [box] = boxesFromProbabilityMap(
            map(40, 20, [[0, 0, 39, 19]]),
            40,
            20,
        );

        expect(box).toEqual({ x0: 0, y0: 0, x1: 40, y1: 20 });
    });
});

describe('detectionInputSize', () => {
    it('keeps the aspect ratio, caps the long side and rounds to multiples of 32', () => {
        const size = detectionInputSize(4032, 2268, 1920);

        expect(size.width).toBe(1920);
        expect(size.width % 32).toBe(0);
        expect(size.height % 32).toBe(0);
        expect(Math.abs(size.height / size.width - 2268 / 4032)).toBeLessThan(
            0.03,
        );
    });

    it('never upscales and never goes below 32', () => {
        expect(detectionInputSize(500, 300, 1920)).toEqual({
            width: 512,
            height: 288,
        });
        expect(detectionInputSize(10, 10, 1920)).toEqual({
            width: 32,
            height: 32,
        });
    });
});
