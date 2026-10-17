import {
    candidatesOf,
    type Candidate,
    type LabelKey,
    type NutrientKey,
    type Reading,
} from '@/lib/nutrition-label';
import type { Box, OcrItem } from '@/lib/ocr/engine/types';
import {
    splitItem,
    type HeaderSegment,
    type LabelCell,
    type Token,
} from './cells';
import { chooseColumn, type ColumnBasis } from './columns';
import { toPer100 } from './portions';

type Column = {
    x0: number;
    x1: number;
    tokens: Token[];
    basis: ColumnBasis;
    headerText: string;
};

export type TableResult = {
    reading: Reading;
    /** Where the table is on the photo. */
    region: Box;
    converted: boolean;
    warnings: string[];
    chosen: ColumnBasis | null;
    /** What the analysis saw, for diagnostics. */
    columns: {
        basis: ColumnBasis;
        headerText: string;
        x0: number;
        x1: number;
        sample: string;
    }[];
    rows: string[];
};

const centreY = (box: Box) => (box.y0 + box.y1) / 2;
const centreX = (box: Box) => (box.x0 + box.x1) / 2;
const median = (values: number[], fallback = 0) => {
    const sorted = [...values].sort((a, b) => a - b);

    return sorted.length === 0
        ? fallback
        : sorted[Math.floor(sorted.length / 2)];
};
const unionOf = (boxes: Box[]): Box => ({
    x0: Math.min(...boxes.map((box) => box.x0)),
    y0: Math.min(...boxes.map((box) => box.y0)),
    x1: Math.max(...boxes.map((box) => box.x1)),
    y1: Math.max(...boxes.map((box) => box.y1)),
});

/**
 * Vertical columns of numbers. Numbers printed in a column share an edge (right-aligned values share their
 * right edge); lines holding several numbers have guessed positions, so they never define a column.
 */
function clusterColumns(tokens: Token[]): Token[][] {
    const width = median(
        tokens.map((token) => token.box.x1 - token.box.x0),
        40,
    );
    const tolerance = width * 0.3;
    const reliable = tokens.filter((token) => token.solo);
    const clusters: Token[][] = [];

    for (const token of [...(reliable.length >= 2 ? reliable : tokens)].sort(
        (a, b) => a.box.x1 - b.box.x1,
    )) {
        const cluster = clusters.find((members) =>
            members.some(
                (member) =>
                    Math.abs(member.box.x1 - token.box.x1) <= tolerance ||
                    Math.abs(member.box.x0 - token.box.x0) <= tolerance ||
                    Math.abs(centreX(member.box) - centreX(token.box)) <=
                        tolerance,
            ),
        );

        if (cluster) cluster.push(token);
        else clusters.push([token]);
    }

    // Linking by neighbours can chain a stray number into a column: keep members near the column's edges.
    return clusters.map((members) => {
        if (members.length < 4) return members;

        const right = median(
            members.map((member) => member.box.x1),
            0,
        );
        const left = median(
            members.map((member) => member.box.x0),
            0,
        );

        return members.filter(
            (member) =>
                Math.abs(member.box.x1 - right) <= tolerance * 2 ||
                Math.abs(member.box.x0 - left) <= tolerance * 2,
        );
    });
}

/** The longest vertical run of a column's tokens: a stray number far above or below is dropped. */
function mainRun(tokens: Token[], gap: number): Token[] {
    const sorted = [...tokens].sort((a, b) => centreY(a.box) - centreY(b.box));
    const runs: Token[][] = [[sorted[0]]];

    for (const token of sorted.slice(1)) {
        const run = runs[runs.length - 1];

        if (centreY(token.box) - centreY(run[run.length - 1].box) > gap)
            runs.push([token]);
        else run.push(token);
    }

    return runs.reduce((best, run) => (run.length > best.length ? run : best));
}

/** One header per column may say several things ("pour 20 g", "(1 portion*)"): keep the most telling. */
function combineBasis(bases: ColumnBasis[]): ColumnBasis {
    const pick = (predicate: (basis: ColumnBasis) => boolean) =>
        bases.find(predicate);

    return (
        pick((basis) => basis.kind === 'prepared') ??
        pick((basis) => basis.kind === '100') ??
        pick((basis) => basis.kind === 'portion' && basis.size !== null) ??
        pick((basis) => basis.kind === 'portion') ??
        pick((basis) => basis.kind === 'percent') ?? {
            kind: 'other',
            unit: null,
            size: null,
        }
    );
}

export function readTable(items: OcrItem[]): TableResult | null {
    const parts = items.map((item, index) => {
        const part = splitItem(item);
        for (const token of part.tokens) token.item = index;

        return part;
    });
    const tokens = parts
        .flatMap((part) => part.tokens)
        .filter((token) => /\d/.test(token.raw));

    if (tokens.length < 3) return null;

    const tokenHeight = Math.max(
        20,
        median(
            tokens.map((token) => token.box.y1 - token.box.y0),
            30,
        ),
    );

    // Columns of numbers first: they are the most reliable thing on a table.
    let groups = clusterColumns(tokens)
        .map((group) => mainRun(group, tokenHeight * 6))
        .filter((group) => group.length >= 3);
    if (groups.length === 0) {
        groups = clusterColumns(tokens)
            .map((group) => mainRun(group, tokenHeight * 6))
            .filter((group) => group.length >= 2);
    }
    if (groups.length === 0) return null;

    // Keep the groups that share the vertical extent of the biggest one.
    const biggest = groups.reduce((best, group) =>
        group.length > best.length ? group : best,
    );
    const bigTop = Math.min(...biggest.map((token) => token.box.y0));
    const bigBottom = Math.max(...biggest.map((token) => token.box.y1));
    groups = groups.filter((group) => {
        const top = Math.min(...group.map((token) => token.box.y0));
        const bottom = Math.max(...group.map((token) => token.box.y1));

        return (
            Math.min(bottom, bigBottom) - Math.max(top, bigTop) >
            tokenHeight * 2
        );
    });

    const columns: Column[] = groups
        .map((group) => ({
            x0: Math.min(...group.map((token) => token.box.x0)),
            x1: Math.max(...group.map((token) => token.box.x1)),
            tokens: [...group],
            basis: { kind: 'other', unit: null, size: null } as ColumnBasis,
            headerText: '',
        }))
        .sort((a, b) => a.x0 - b.x0);

    const top =
        Math.min(
            ...columns.flatMap((column) =>
                column.tokens.map((token) => token.box.y0),
            ),
        ) -
        tokenHeight * 1.2;
    const bottom =
        Math.max(
            ...columns.flatMap((column) =>
                column.tokens.map((token) => token.box.y1),
            ),
        ) +
        tokenHeight * 1.2;
    const columnCentre = (column: Column) => (column.x0 + column.x1) / 2;
    const nearestColumn = (x: number) =>
        columns.reduce((best, column) =>
            Math.abs(x - columnCentre(column)) <
            Math.abs(x - columnCentre(best))
                ? column
                : best,
        );

    // Numbers of lines holding several numbers (their positions are guesses) join the nearest column; a
    // "kJ / kcal" pair printed together stays together.
    const placed = new Set(columns.flatMap((column) => column.tokens));
    const loose = tokens.filter(
        (token) =>
            !placed.has(token) &&
            centreY(token.box) >= top &&
            centreY(token.box) <= bottom &&
            token.box.x0 > columns[0].x0 - (columns[0].x1 - columns[0].x0) * 4,
    );
    const byItem = new Map<number, Token[]>();
    for (const token of loose)
        byItem.set(token.item, [...(byItem.get(token.item) ?? []), token]);
    for (const group of byItem.values()) {
        const energy = group.filter(
            (token) => token.unit === 'kcal' || token.unit === 'kj',
        );
        const pairCentre =
            energy.length > 0
                ? energy.reduce((sum, token) => sum + centreX(token.box), 0) /
                  energy.length
                : null;

        for (const token of group) {
            const isEnergy = token.unit === 'kcal' || token.unit === 'kj';
            nearestColumn(
                isEnergy && pairCentre !== null
                    ? pairCentre
                    : centreX(token.box),
            ).tokens.push(token);
        }
    }

    // Labels sitting on the table, left of the columns.
    const labels = parts
        .flatMap((part) => (part.label ? [part.label] : []))
        .filter(
            (label) =>
                centreY(label.box) >= top - tokenHeight &&
                centreY(label.box) <= bottom + tokenHeight * 1.5 &&
                label.box.x0 < columns[0].x0,
        );

    if (new Set(labels.map((label) => label.key)).size < 2) return null;

    // Headers: phrases like "pour 100 g" above the first rows, assigned to the closest column.
    const headers = parts
        .flatMap((part) => part.headers)
        .filter(
            (header) =>
                centreY(header.box) < top + tokenHeight * 2 &&
                centreY(header.box) > top - tokenHeight * 10,
        );
    const byColumn = new Map<Column, HeaderSegment[]>();
    for (const header of headers) {
        const target = nearestColumn(centreX(header.box));
        byColumn.set(target, [...(byColumn.get(target) ?? []), header]);
    }
    for (const column of columns) {
        const own = (byColumn.get(column) ?? []).sort(
            (a, b) => a.box.y0 - b.box.y0,
        );
        column.headerText = own.map((header) => header.text).join(' ');
        if (own.length > 0)
            column.basis = combineBasis(own.map((header) => header.basis));
    }

    const summary = () =>
        columns.map((column) => ({
            basis: column.basis,
            headerText: column.headerText,
            x0: Math.round(column.x0),
            x1: Math.round(column.x1),
            sample: column.tokens
                .map(
                    (token) =>
                        `${token.raw}${token.unit}@${Math.round(centreY(token.box))}`,
                )
                .join(' '),
        }));
    const warnings: string[] = [];
    const chosen = chooseColumn(columns);
    const seen = new Set<NutrientKey>(
        labels
            .map((label) => label.key)
            .filter((key): key is NutrientKey => key !== 'kcal'),
    );
    const reading: Reading = {
        seen,
        belowLimit: new Set(),
        basis: 'unknown',
        candidates: {},
    };
    const region = unionOf([
        ...labels.map((label) => label.box),
        ...columns.flatMap((column) => column.tokens.map((token) => token.box)),
    ]);

    if (chosen === null) {
        warnings.push(
            columns.some((column) => column.basis.kind === 'portion')
                ? 'Seule une portion de taille inconnue est indiquée : rien n’a été rempli.'
                : 'Aucune colonne « pour 100 g » exploitable : rien n’a été rempli.',
        );

        return {
            reading,
            region,
            converted: false,
            warnings,
            chosen: null,
            columns: summary(),
            rows: [],
        };
    }

    const column = columns[chosen.index];
    const portion =
        column.basis.kind === 'portion' && column.basis.size !== null
            ? column.basis.size
            : null;
    if (chosen.ambiguous) {
        warnings.push(
            column.basis.kind === 'other'
                ? 'Les en-têtes de colonnes sont illisibles : la première colonne a été lue, vérifiez qu’elle est bien « pour 100 g ».'
                : 'Plusieurs colonnes « pour 100 » : la première a été lue.',
        );
    }
    if (column.basis.unit === 'ml')
        warnings.push(
            'Valeurs pour 100 ml (liquide) : elles sont enregistrées comme valeurs pour 100.',
        );
    if (portion !== null)
        warnings.push(
            `Valeurs converties depuis la portion de ${portion} ${column.basis.unit ?? 'g'} (pas de colonne « pour 100 g »), à vérifier.`,
        );

    // Rows of values in the chosen column, each matched to the label on its line.
    const nutrientTokens = column.tokens
        .filter(
            (token) =>
                token.unit === '' || token.unit === 'g' || token.unit === 'mg',
        )
        .sort((a, b) => centreY(a.box) - centreY(b.box));
    const rows: {
        tokens: Token[];
        y: number;
        label: LabelCell | null;
        key: LabelKey | null;
    }[] = [];
    for (const token of nutrientTokens) {
        const row = rows[rows.length - 1];

        if (row && centreY(token.box) - row.y < tokenHeight * 0.6) {
            row.tokens.push(token);
            row.y =
                row.tokens.reduce((sum, t) => sum + centreY(t.box), 0) /
                row.tokens.length;
        } else {
            rows.push({
                tokens: [token],
                y: centreY(token.box),
                label: null,
                key: null,
            });
        }
    }

    const nutrientLabels = labels.filter((label) => label.key !== 'kcal');
    const pairs = nutrientLabels
        .flatMap((label) =>
            rows.map((row) => ({
                label,
                row,
                gap: Math.abs(row.y - centreY(label.box)),
            })),
        )
        .filter(
            ({ label, gap }) =>
                gap <=
                Math.max(label.box.y1 - label.box.y0, tokenHeight) * 0.75,
        )
        .sort((a, b) => a.gap - b.gap);
    const usedLabels = new Set<LabelCell>();
    for (const { label, row } of pairs) {
        if (row.label || usedLabels.has(label)) continue;
        row.label = label;
        row.key = label.key;
        usedLabels.add(label);
    }

    // Text cells that name a row without being readable ("Gucices", "Framnta"): their rows must not borrow another label.
    const unreadable = items.filter(
        (item, index) =>
            !parts[index].label &&
            parts[index].tokens.length === 0 &&
            parts[index].headers.length === 0 &&
            /[a-z]{3}/i.test(item.text) &&
            item.box.x0 < columns[0].x0 &&
            centreY(item.box) >= top - tokenHeight &&
            centreY(item.box) <= bottom,
    );
    const hasUnreadableLabel = (row: { y: number }) =>
        unreadable.some(
            (item) =>
                Math.abs(centreY(item.box) - row.y) <=
                Math.max(item.box.y1 - item.box.y0, tokenHeight) * 0.75,
        );

    // A value printed under its label (labels spread over two lines): attach it to the closest label above that has no value.
    for (const row of rows.filter(
        (candidate) => !candidate.label && !hasUnreadableLabel(candidate),
    )) {
        const owner = [...nutrientLabels]
            .sort((a, b) => centreY(b.box) - centreY(a.box))
            .find(
                (label) =>
                    !usedLabels.has(label) &&
                    centreY(label.box) < row.y &&
                    row.y - centreY(label.box) <=
                        (label.box.y1 - label.box.y0) * 2.6,
            );

        if (owner) {
            row.label = owner;
            row.key = owner.key;
            usedLabels.add(owner);
        }
    }

    // Salt is the last nutrient of a European table: a "salt" label on a row that has rows below it was matched one row too high.
    const saltIndex = rows.findIndex(
        (row) =>
            row.key === 'salt' && row.label !== null && row.label.score >= 0.9,
    );
    if (
        saltIndex >= 0 &&
        saltIndex < rows.length - 1 &&
        rows[rows.length - 1].key === null
    ) {
        rows[saltIndex].key = null;
        rows[saltIndex].label = null;
        rows[rows.length - 1].key = 'salt';
    }

    // Standard order of a European table: when labels are unreadable or doubtful, the position of a row tells what it is.
    const canonical: LabelKey[] = [
        'fat',
        'saturated_fat',
        'carbs',
        'sugars',
        'fiber',
        'protein',
        'salt',
    ];
    const orders: LabelKey[][] = [
        canonical,
        ['fat', 'saturated_fat', 'carbs', 'sugars', 'protein', 'salt'],
    ];
    const isStrong = (row: (typeof rows)[number]) =>
        row.label !== null && row.label.score >= 0.9;

    if (rows.some((row) => row.key === null || !isStrong(row))) {
        let best: {
            start: number;
            order: LabelKey[];
            agreements: number;
        } | null = null;

        for (const order of orders) {
            for (let start = 0; start + order.length <= rows.length; start++) {
                const inside = rows.slice(start, start + order.length);
                const outside = rows.filter((row) => !inside.includes(row));
                const consistent =
                    inside.every(
                        (row, index) =>
                            !isStrong(row) || row.key === order[index],
                    ) && outside.every((row) => !isStrong(row));
                const agreements = inside.filter(
                    (row, index) => isStrong(row) && row.key === order[index],
                ).length;

                if (
                    consistent &&
                    (best === null || agreements > best.agreements)
                )
                    best = { start, order, agreements };
            }
        }

        if (best) {
            const { start, order } = best;
            rows.forEach((row, index) => {
                row.key =
                    index >= start && index < start + order.length
                        ? order[index - start]
                        : isStrong(row)
                          ? row.key
                          : null;
            });

            // Without a fibre slot, a sugars row whose label cannot be read may be a fibre row whose sugars ("<0.5 g") were lost.
            if (order.length === 6)
                rows.forEach((row) => {
                    if (
                        row.key === 'sugars' &&
                        !isStrong(row) &&
                        hasUnreadableLabel(row)
                    )
                        row.key = null;
                });
        }
    }

    if (rows.some((row) => row.key === null)) {
        // A single unlabelled row between two known ones, with exactly one standard slot between them, is that slot.
        rows.forEach((row, index) => {
            if (row.key !== null) return;

            const beforeIndex = rows
                .slice(0, index)
                .map((r) => r.key)
                .findLastIndex((key) => key !== null);
            const afterOffset = rows
                .slice(index + 1)
                .findIndex((r) => r.key !== null);
            const afterIndex =
                afterOffset < 0 ? rows.length : index + 1 + afterOffset;
            const from =
                beforeIndex < 0
                    ? -1
                    : canonical.indexOf(rows[beforeIndex].key as LabelKey);
            const to =
                afterIndex >= rows.length
                    ? canonical.length
                    : canonical.indexOf(rows[afterIndex].key as LabelKey);
            const between = canonical
                .slice(from + 1, to)
                .filter((key) => !rows.some((other) => other.key === key));
            const unlabelled = rows
                .slice(beforeIndex + 1, afterIndex)
                .filter((r) => r.key === null).length;

            if (between.length === 1 && unlabelled === 1) row.key = between[0];
        });
    }

    // The first value row under the energy is the fat, and the next one its saturates when it is not larger.
    const energyYs = column.tokens
        .filter((token) => token.unit === 'kcal' || token.unit === 'kj')
        .map((token) => centreY(token.box));
    const numeric = (row: (typeof rows)[number]) =>
        Number(
            row.tokens[0].raw
                .replace(/[oil|]/gi, (c) => (/o/i.test(c) ? '0' : '1'))
                .replace(',', '.'),
        );

    if (
        energyYs.length > 0 &&
        rows.length > 1 &&
        rows[0].key === null &&
        !rows.some((row) => row.key === 'fat') &&
        rows[0].y > Math.max(...energyYs)
    ) {
        rows[0].key = 'fat';

        if (
            rows[1].key === null &&
            !rows.some((row) => row.key === 'saturated_fat') &&
            numeric(rows[1]) <= numeric(rows[0])
        ) {
            rows[1].key = 'saturated_fat';
        }
    }

    const rowsSummary = rows.map(
        (row) =>
            `${row.key ?? '?'}:${row.tokens.map((token) => token.raw + token.unit).join('+')}`,
    );
    const scale = (value: number) =>
        portion === null ? value : toPer100(value, portion);
    const numberOf = (token: Token) =>
        Number(
            token.raw
                .replace(/[oil|]/gi, (c) => (/o/i.test(c) ? '0' : '1'))
                .replace(',', '.'),
        );

    // Energy: the kcal printed next to (or under) the energy label, else the first kcal of the column.
    const energyLabels = labels.filter((label) => label.key === 'kcal');
    const energyTokens = column.tokens.filter(
        (token) => token.unit === 'kcal' || token.unit === 'kj',
    );
    const nearEnergy = energyTokens.filter(
        (token) =>
            energyLabels.length === 0 ||
            energyLabels.some(
                (label) =>
                    centreY(token.box) >= centreY(label.box) - tokenHeight &&
                    centreY(token.box) - centreY(label.box) <=
                        (label.box.y1 - label.box.y0) * 2.6,
            ),
    );
    const kcalToken =
        nearEnergy.find((token) => token.unit === 'kcal') ??
        energyTokens.find((token) => token.unit === 'kcal');
    const kjToken =
        nearEnergy.find((token) => token.unit === 'kj') ??
        energyTokens.find((token) => token.unit === 'kj');

    if (kcalToken) reading.kcal = Math.round(scale(numberOf(kcalToken)));
    else if (kjToken)
        reading.kcal = Math.round(scale(numberOf(kjToken)) / 4.184);

    for (const row of rows) {
        if (row.key === null || row.key === 'kcal') continue;

        seen.add(row.key as NutrientKey);
        const token = row.tokens[0];

        if (token.lessThan) {
            reading.belowLimit?.add(row.key as NutrientKey);
            continue;
        }

        const options = candidatesOf(
            row.key as NutrientKey,
            token.raw,
            token.unit === 'mg' ? 'mg' : token.unit,
            reading.kcal !== undefined,
        ).map((candidate): Candidate => ({
            ...candidate,
            value: scale(
                token.unit === 'mg' ? candidate.value / 1000 : candidate.value,
            ),
        }));

        if (options.length > 0)
            reading.candidates[row.key as NutrientKey] = options;
    }

    reading.basis =
        column.basis.kind === '100' || portion !== null ? '100g' : 'unknown';

    return {
        reading,
        region,
        converted: portion !== null,
        warnings,
        chosen: column.basis,
        columns: summary(),
        rows: rowsSummary,
    };
}
