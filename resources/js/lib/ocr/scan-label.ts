import { parseLabelItems } from '@/lib/label-layout';
import { localizeTable } from '@/lib/label-layout/localize';
import type { ParsedLabel } from '@/lib/nutrition-label';
import { disposeEngine, readLabel, type ReadOptions } from './engine/client';
import type { Box, OcrItem, Size } from './engine/types';

export type ScanOptions = ReadOptions & {
    /** 'auto' reads the table again at full resolution when the first reading found little. */
    refine?: 'auto' | 'always' | 'never';
};

/** What is kept of a scanned photo so it can be read again on a chosen region. */
export type ScanPhoto = { image: Blob; size: Size; region: Box | null };

export type ScanResult = {
    parsed: ParsedLabel;
    items: OcrItem[];
    size: Size;
    /** The part of the photo the final reading looked at (the whole photo when null). */
    region: Box | null;
    passes: number;
};

/** A reading is worth another look when it holds fewer values than a usual table. */
const SPARSE = 7;

function better(candidate: ParsedLabel, current: ParsedLabel): boolean {
    return candidate.found.length > current.found.length;
}

/**
 * Reads a nutrition label: the whole photo first; if the table is found but little was read, the table
 * is read again at full resolution. With an explicit region (manual crop) only that region is read.
 */
export async function scanLabel(
    image: Blob,
    options: ScanOptions = {},
): Promise<ScanResult> {
    const { refine = 'auto', onProgress, region, ...engine } = options;

    try {
        if (region) {
            const { items, size } = await readLabel(image, {
                ...engine,
                region,
                keepAlive: true,
                onProgress,
            });

            return {
                parsed: parseLabelItems(items),
                items,
                size,
                region,
                passes: 1,
            };
        }

        const first = await readLabel(image, {
            ...engine,
            keepAlive: true,
            onProgress: (ratio, stage) =>
                onProgress?.(ratio * (refine === 'never' ? 1 : 0.6), stage),
        });
        let best: ScanResult = {
            parsed: parseLabelItems(first.items),
            items: first.items,
            size: first.size,
            region: null,
            passes: 1,
        };
        const located =
            refine === 'never' ? null : localizeTable(first.items, first.size);

        if (
            located &&
            (refine === 'always' || best.parsed.found.length < SPARSE)
        ) {
            const second = await readLabel(image, {
                ...engine,
                region: located.region,
                keepAlive: true,
                onProgress: (ratio, stage) =>
                    onProgress?.(0.6 + ratio * 0.4, stage),
            });
            const parsed = parseLabelItems(second.items);

            best = better(parsed, best.parsed)
                ? {
                      parsed,
                      items: second.items,
                      size: second.size,
                      region: located.region,
                      passes: 2,
                  }
                : { ...best, passes: 2 };
        }

        return best;
    } finally {
        if (!engine.keepAlive) disposeEngine();
    }
}
