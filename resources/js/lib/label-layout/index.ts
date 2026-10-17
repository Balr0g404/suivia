import { solveReadings, type ParsedLabel } from '@/lib/nutrition-label';
import type { OcrItem } from '@/lib/ocr/engine/types';
import { readInline } from './inline';
import { readTable } from './table';

/**
 * Reads a nutrition table from the text lines of a photo, using where each line is: columns of numbers,
 * the header saying what they are per, labels in several languages, a running-text fallback.
 */
export function parseLabelItems(items: OcrItem[]): ParsedLabel {
    const table = readTable(items);
    const tableResult = table ? solveReadings([table.reading]) : null;
    const inlineReading = readInline(items);
    const inlineResult = inlineReading ? solveReadings([inlineReading]) : null;

    // Running text is a fallback for labels without a table, never a rival to a table that was found.
    if (
        inlineResult &&
        (!tableResult ||
            (tableResult.found.length < 3 &&
                inlineResult.found.length > tableResult.found.length))
    ) {
        return inlineResult;
    }

    if (tableResult && table) {
        return {
            ...tableResult,
            converted: table.converted ? [...tableResult.found] : [],
            warnings: table.warnings,
            table: table.region,
            debug: table.columns,
            rows: table.rows,
        } as ParsedLabel;
    }

    return solveReadings([
        { seen: new Set(), basis: 'unknown', candidates: {} },
    ]);
}
