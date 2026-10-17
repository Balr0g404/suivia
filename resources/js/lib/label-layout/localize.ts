import type { Box, OcrItem, Size } from '@/lib/ocr/engine/types';
import { splitItem } from './cells';
import { readTable } from './table';

const median = (values: number[]) =>
    [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

/**
 * Where the nutrition table is on the photo, with a margin that keeps its header and energy line:
 * the table found by the layout analysis, or for running text the lines that name nutrients.
 * `confidence` is the share of the usual seven table rows that were found.
 */
export function localizeTable(
    items: OcrItem[],
    size: Size,
): { region: Box; confidence: number } | null {
    if (items.length === 0) return null;

    const lineHeight = Math.max(
        20,
        median(items.map((item) => item.box.y1 - item.box.y0)),
    );
    const table = readTable(items);
    let box: Box | null = table?.region ?? null;
    let confidence = table ? Math.min(1, table.rows.length / 7) : 0;

    if (box === null) {
        const named = items.filter((item) => splitItem(item).label !== null);

        if (named.length === 0) return null;

        // The densest vertical group of lines that name nutrients.
        const sorted = [...named].sort((a, b) => a.box.y0 - b.box.y0);
        const groups: OcrItem[][] = [[sorted[0]]];
        for (const item of sorted.slice(1)) {
            const group = groups[groups.length - 1];

            if (item.box.y0 - group[group.length - 1].box.y1 > lineHeight * 4)
                groups.push([item]);
            else group.push(item);
        }
        const best = groups.reduce((a, b) => (b.length > a.length ? b : a));

        box = {
            x0: Math.min(...best.map((item) => item.box.x0)),
            y0: Math.min(...best.map((item) => item.box.y0)),
            x1: Math.max(...best.map((item) => item.box.x1)),
            y1: Math.max(...best.map((item) => item.box.y1)),
        };
        confidence = Math.min(1, best.length / 7);
    }

    return {
        region: {
            x0: Math.max(0, box.x0 - size.width * 0.03),
            y0: Math.max(0, box.y0 - lineHeight * 4),
            x1: Math.min(size.width, box.x1 + size.width * 0.03),
            y1: Math.min(size.height, box.y1 + lineHeight * 1.5),
        },
        confidence,
    };
}
