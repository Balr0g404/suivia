import {
    candidatesOf,
    type Candidate,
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

    return clusters;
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
                centreY(label.box) <= bottom &&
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

    // Rows: each label takes the token of the column that sits on its line; leftovers below attach to the label above.
    const free = new Set(column.tokens);
    const claimed = new Map<LabelCell, Token[]>();
    const ordered = [...labels].sort((a, b) => centreY(a.box) - centreY(b.box));
    const reach = (label: LabelCell, token: Token) =>
        Math.max(label.box.y1 - label.box.y0, token.box.y1 - token.box.y0) *
        0.75;

    for (const label of ordered) {
        const wanted =
            label.key === 'kcal'
                ? new Set(['kcal', 'kj'])
                : new Set(['', 'g', 'mg']);
        const near = [...free]
            .filter(
                (token) =>
                    wanted.has(token.unit) &&
                    Math.abs(centreY(token.box) - centreY(label.box)) <=
                        reach(label, token),
            )
            .sort(
                (a, b) =>
                    Math.abs(centreY(a.box) - centreY(label.box)) -
                    Math.abs(centreY(b.box) - centreY(label.box)),
            );

        if (near.length > 0) {
            claimed.set(label, [near[0]]);
            free.delete(near[0]);
        }
    }
    for (const token of [...free].sort((a, b) => a.box.y0 - b.box.y0)) {
        const isEnergy = token.unit === 'kcal' || token.unit === 'kj';
        const owner = [...ordered]
            .reverse()
            .find(
                (label) =>
                    centreY(label.box) < centreY(token.box) &&
                    centreY(token.box) - centreY(label.box) <=
                        (label.box.y1 - label.box.y0) * 2.6 &&
                    (isEnergy
                        ? label.key === 'kcal'
                        : label.key !== 'kcal' && !claimed.has(label)),
            );

        if (owner && (isEnergy || !claimed.has(owner))) {
            claimed.set(owner, [...(claimed.get(owner) ?? []), token]);
            free.delete(token);
        }
    }

    const rowsSummary = [...claimed].map(
        ([label, list]) =>
            `${label.key}:${list.map((token) => token.raw + token.unit).join('+')}`,
    );
    const scale = (value: number) =>
        portion === null ? value : toPer100(value, portion);
    const numberOf = (token: Token) =>
        Number(
            token.raw
                .replace(/[oil|]/gi, (c) => (/o/i.test(c) ? '0' : '1'))
                .replace(',', '.'),
        );
    const energyTokens = [...claimed.entries()]
        .filter(([label]) => label.key === 'kcal')
        .flatMap(([, list]) => list);
    const kcalToken =
        energyTokens.find((token) => token.unit === 'kcal') ??
        column.tokens.find((token) => token.unit === 'kcal');
    const kjToken = energyTokens.find((token) => token.unit === 'kj');

    if (kcalToken) reading.kcal = Math.round(scale(numberOf(kcalToken)));
    else if (kjToken)
        reading.kcal = Math.round(scale(numberOf(kjToken)) / 4.184);

    for (const [label, list] of claimed) {
        if (label.key === 'kcal') continue;

        const token = list.find(
            (candidate) =>
                candidate.unit === '' ||
                candidate.unit === 'g' ||
                candidate.unit === 'mg',
        );
        if (!token) continue;
        if (token.lessThan) {
            reading.belowLimit?.add(label.key as NutrientKey);
            continue;
        }

        const options = candidatesOf(
            label.key as NutrientKey,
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
            reading.candidates[label.key as NutrientKey] = options;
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
