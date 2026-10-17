import { normalize } from './keywords';

export type ColumnBasis = {
    kind: '100' | 'portion' | 'percent' | 'prepared' | 'other';
    unit: 'g' | 'ml' | null;
    size: number | null;
};

const PREPARED =
    /prepar|reconstitu|made up|prepared|bereid|zubereitet|tillagad|tilberedt|\bde lait\b|avec (du )?(lait|eau)|with milk|lait ?\+|\+ ?lait/;

/** What a column header says the values are per: 100 g/ml, a portion of some size, a percentage, a preparation. */
export function columnBasis(header: string): ColumnBasis {
    const text = normalize(header);

    if (PREPARED.test(text))
        return { kind: 'prepared', unit: null, size: null };

    const quantity = /(\d+(?:[.,]\d+)?)\s*(g|ml|gr)\b/.exec(text);

    if (quantity) {
        const size = Number(quantity[1].replace(',', '.'));
        const unit = quantity[2] === 'ml' ? 'ml' : 'g';

        return size === 100
            ? { kind: '100', unit, size: null }
            : { kind: 'portion', unit, size };
    }

    if (/portion|portie|serving|servering/.test(text))
        return { kind: 'portion', unit: null, size: null };
    if (/%|\b(ar|vnr|nrv|ri|rda|gda)\b/.test(text))
        return { kind: 'percent', unit: null, size: null };

    return { kind: 'other', unit: null, size: null };
}

/**
 * Which value column to read. Order: per 100 g, per 100 ml, an unlabelled column, then a portion column
 * whose size is known (it gets converted). Prepared and percentage columns are never read.
 * `ambiguous` means several equivalent candidates existed and the first was taken.
 */
export function chooseColumn(
    columns: { basis: ColumnBasis }[],
): { index: number; ambiguous: boolean } | null {
    const indexes = (predicate: (basis: ColumnBasis) => boolean) =>
        columns.flatMap((column, index) =>
            predicate(column.basis) ? [index] : [],
        );

    const groups = [
        indexes((basis) => basis.kind === '100' && basis.unit !== 'ml'),
        indexes((basis) => basis.kind === '100' && basis.unit === 'ml'),
        indexes((basis) => basis.kind === 'other'),
        indexes((basis) => basis.kind === 'portion' && basis.size !== null),
    ];

    for (const group of groups) {
        if (group.length > 0)
            return { index: group[0], ambiguous: group.length > 1 };
    }

    return null;
}
