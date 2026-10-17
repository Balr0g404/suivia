import type { OcrItem } from './types';

/** Groups items into text lines by vertical proximity, each line sorted from left to right. */
export function orderIntoLines(items: OcrItem[]): OcrItem[][] {
    if (items.length === 0) return [];

    const heights = items
        .map((item) => item.box.y1 - item.box.y0)
        .sort((a, b) => a - b);
    const median = heights[Math.floor(heights.length / 2)] || 20;
    const centre = (item: OcrItem) => (item.box.y0 + item.box.y1) / 2;
    const rows: { centre: number; items: OcrItem[] }[] = [];

    for (const item of [...items].sort((a, b) => centre(a) - centre(b))) {
        const row = rows.find(
            (candidate) =>
                Math.abs(candidate.centre - centre(item)) < median * 0.6,
        );

        if (row) {
            row.items.push(item);
            row.centre =
                row.items.reduce((sum, member) => sum + centre(member), 0) /
                row.items.length;
        } else {
            rows.push({ centre: centre(item), items: [item] });
        }
    }

    return rows
        .sort((a, b) => a.centre - b.centre)
        .map((row) => row.items.sort((a, b) => a.box.x0 - b.box.x0));
}
