import { describe, expect, it } from 'vite-plus/test';
import { orderIntoLines } from './reading-order';
import type { OcrItem } from './types';

const item = (
    text: string,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
): OcrItem => ({
    text,
    box: { x0, y0, x1, y1 },
    confidence: 0.9,
});

describe('orderIntoLines', () => {
    it('groups items by vertical overlap and sorts each line left to right', () => {
        const lines = orderIntoLines([
            item('29 g', 300, 52, 360, 78),
            item('Sel', 20, 50, 70, 76),
            item('Énergie', 20, 10, 120, 36),
            item('365 kcal', 300, 8, 400, 36),
        ]);

        expect(lines.map((line) => line.map((i) => i.text))).toEqual([
            ['Énergie', '365 kcal'],
            ['Sel', '29 g'],
        ]);
    });

    it('copes with slightly tilted lines', () => {
        const lines = orderIntoLines([
            item('a', 10, 10, 60, 36),
            item('b', 200, 20, 260, 46),
            item('c', 10, 70, 60, 96),
            item('d', 200, 82, 260, 108),
        ]);

        expect(lines.map((line) => line.map((i) => i.text))).toEqual([
            ['a', 'b'],
            ['c', 'd'],
        ]);
    });

    it('is empty for no items', () => {
        expect(orderIntoLines([])).toEqual([]);
    });
});
