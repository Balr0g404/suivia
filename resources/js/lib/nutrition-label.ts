export type NutrientKey =
    | 'protein'
    | 'carbs'
    | 'sugars'
    | 'fat'
    | 'saturated_fat'
    | 'fiber'
    | 'salt';
export type LabelKey = NutrientKey | 'kcal';
export type LabelValues = Partial<Record<LabelKey, number>>;
export type ParsedLabel = {
    values: LabelValues;
    found: LabelKey[];
    /** Values that were not read as printed but repaired (lost comma, misread "g"): to be double-checked. */
    repaired: LabelKey[];
    /** Values worked out from the calories because their line was printed but unreadable. */
    deduced: LabelKey[];
    /** Values converted from a per-portion column to per 100 g. */
    converted: LabelKey[];
    /** Reasons for caution (several 100 columns, per 100 ml...), shown with the result. */
    warnings: string[];
    /** Where the table is on the photo (pixels), when the layout analysis found it. */
    table?: { x0: number; y0: number; x1: number; y1: number };
    basis: '100g' | 'portion' | 'unknown';
};

export const NUTRIENTS: NutrientKey[] = [
    'protein',
    'carbs',
    'sugars',
    'fat',
    'saturated_fat',
    'fiber',
    'salt',
];

/**
 * Order matters: a line is attributed to the first nutrient whose pattern matches. Patterns work on
 * accent-free lower-case text and tolerate a cut-off first letter ("nergie", "lucides", "rotéines").
 */
const LINES: [NutrientKey, RegExp][] = [
    ['saturated_fat', /satur|acides?\s+gras/],
    ['sugars', /sucres?|sugars?/],
    ['fiber', /fibres?|fiber/],
    ['fat', /\bgrasses?\b|lipides?|\bfat\b/],
    ['carbs', /ucides?|carbohydrates?/],
    ['protein', /roteines?|\bprotein/],
    ['salt', /\bsel\b|\bsalt\b|^\W{0,3}el\b/],
];

/** A possible reading of one printed number, with how far it is from what the OCR literally gave. */
export type Candidate = { value: number; cost: number; repaired: boolean };

const TOKEN =
    /(<\s*)?(?<![A-Za-z0-9])([0-9OoIl|][0-9OoIl|.,]*)\s*(mg|g|kj|kcal|kd)?(?![A-Za-z0-9])/gi;

function unaccent(text: string): string {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function digitsOf(raw: string): string {
    return raw
        .replace(/[Oo]/g, '0')
        .replace(/[Il|]/g, '1')
        .replace(/,/g, '.')
        .replace(/\.+$/, '');
}

function decimalsOf(value: number): number {
    return (String(Number(value.toFixed(3))).split('.')[1] ?? '').length;
}

/**
 * Every plausible reading of a printed number. Phone photos often lose the decimal comma ("3,5 g" read
 * "359" or "35g") and read the "g" as 9 or 0; readings that need such a repair cost more, and the
 * comma-insertion ones are only offered when calories exist to check them against.
 */
export function candidatesOf(
    key: NutrientKey,
    raw: string,
    unit: string,
    hasKcal: boolean,
): Candidate[] {
    const text = digitsOf(raw);
    const found = new Map<number, Candidate>();
    const offer = (value: number, cost: number, repaired: boolean) => {
        if (!Number.isFinite(value) || value < 0 || value > 100) return;

        const decimals = decimalsOf(value);
        const penalty =
            decimals > 2 || (decimals > 1 && key !== 'salt') ? 2 : 0;
        const known = found.get(value);

        if (!known || known.cost > cost + penalty) {
            found.set(value, { value, cost: cost + penalty, repaired });
        }
    };
    const asNumber = (digits: string, cost: number, repaired: boolean) => {
        if (digits === '') return;

        if (digits.includes('.')) {
            offer(Number(digits), cost, repaired);
        } else if (digits.length > 1 && digits.startsWith('0')) {
            offer(Number(`0.${digits.slice(1)}`), cost, repaired);
        } else {
            offer(Number(digits), cost, repaired);
            if (hasKcal && digits.length > 1) {
                offer(
                    Number(`${digits.slice(0, -1)}.${digits.slice(-1)}`),
                    cost + 0.6,
                    true,
                );
            }
        }
    };

    asNumber(text, 0, false);

    // A "g" glued to the number and read as 9 or 0 ("049" is 0,4 g, "609" is 6,0 g).
    if (unit === '' && text.length > 1 && /[90]$/.test(text)) {
        asNumber(text.slice(0, -1), 0.5, true);
    }

    return [...found.values()];
}

export interface Reading {
    kcal?: number;
    seen: Set<NutrientKey>;
    /** Nutrients printed as "< x": known to be tiny, so never deduced from the calories. */
    belowLimit?: Set<NutrientKey>;
    basis: ParsedLabel['basis'];
    candidates: Partial<Record<NutrientKey, Candidate[]>>;
}

function detectBasis(text: string): {
    basis: ParsedLabel['basis'];
    portionFirst: boolean;
} {
    const per100 = text.search(/100\s*(g|ml)\b/i);
    const portion = text.search(/portion|serving|par\s+\d+\s*(g|ml)\b/i);

    if (per100 >= 0) {
        return {
            basis: '100g',
            portionFirst: portion >= 0 && portion < per100,
        };
    }

    return { basis: portion >= 0 ? 'portion' : 'unknown', portionFirst: false };
}

function energyOf(text: string, portionFirst: boolean): number | undefined {
    const kcal = [
        ...text.matchAll(/(\d+(?:[.,]\d+)?)\s*k[ce][a-z1]{1,3}\b/gi),
    ].map((match) => Number(match[1].replace(',', '.')));
    const index = portionFirst && kcal.length > 1 ? 1 : 0;

    if (kcal[index] !== undefined) {
        return kcal[index] <= 900 ? Math.round(kcal[index]) : undefined;
    }

    const kj = [
        ...text.matchAll(/(\d{1,3}(?:[\s\u00a0]?\d{3})*|\d+)\s*k[jJdD]\b/g),
    ].map((match) => Number(match[1].replace(/[\s\u00a0]/g, '')));
    const value = kj[portionFirst && kj.length > 1 ? 1 : 0];

    return value === undefined ? undefined : Math.round(value / 4.184);
}

function read(text: string): Reading {
    const { basis, portionFirst } = detectBasis(text);
    const kcal = energyOf(text, portionFirst);
    const candidates: Reading['candidates'] = {};
    const seen = new Set<NutrientKey>();

    for (const raw of text.split(/\r?\n/)) {
        const line = unaccent(raw).toLowerCase();
        const key = LINES.find(([, pattern]) => pattern.test(line))?.[0];

        if (key === undefined || candidates[key] !== undefined) continue;
        seen.add(key);

        const numbers = [...unaccent(raw).matchAll(TOKEN)]
            .map((match) => ({
                lessThan: Boolean(match[1]),
                raw: match[2],
                unit: (match[3] ?? '').toLowerCase(),
            }))
            .filter(
                (number) =>
                    /\d/.test(number.raw) &&
                    !['kj', 'kd', 'kcal'].includes(number.unit),
            );
        const chosen = numbers[portionFirst && numbers.length > 1 ? 1 : 0];

        if (chosen === undefined || chosen.lessThan) continue;

        const options = candidatesOf(
            key,
            chosen.raw,
            chosen.unit,
            kcal !== undefined,
        ).map((candidate) =>
            chosen.unit === 'mg'
                ? { ...candidate, value: candidate.value / 1000 }
                : candidate,
        );

        if (options.length > 0) candidates[key] = options;
    }

    return { kcal, seen, basis, candidates };
}

/** Penalty for a combination of values that cannot all be true. */
function inconsistency(
    values: Partial<Record<NutrientKey, number>>,
    kcal?: number,
): number {
    const {
        protein,
        carbs,
        fat,
        sugars,
        saturated_fat: saturated,
        fiber,
    } = values;
    let penalty = 0;

    if (sugars !== undefined && carbs !== undefined && sugars > carbs + 0.05)
        penalty += 20;
    if (saturated !== undefined && fat !== undefined && saturated > fat + 0.05)
        penalty += 20;
    if ((protein ?? 0) + (carbs ?? 0) + (fat ?? 0) > 100) penalty += 20;

    if (kcal !== undefined) {
        const energy =
            4 * (protein ?? 0) +
            4 * (carbs ?? 0) +
            9 * (fat ?? 0) +
            2 * (fiber ?? 0);

        if (energy > kcal * 1.15 + 5) penalty += 20;
        if (protein !== undefined && carbs !== undefined && fat !== undefined) {
            const gap = Math.abs(kcal - energy) / Math.max(kcal, 20);
            penalty += 12 * Math.max(0, gap - 0.08);
        }
    }

    return penalty;
}

/**
 * Reads one or several OCR passes of the same label. Each pass offers possible readings per nutrient;
 * the best combination wins: readings agreed by several passes are favoured, repairs are paid for, and
 * a combination that contradicts itself (sugars above carbohydrates, macros that do not add up to the
 * calories) is rejected.
 */
export function parseNutritionLabels(texts: string[]): ParsedLabel {
    return solveReadings(texts.map(read));
}

/** Picks the best consistent combination among the candidate readings of one or several passes. */
export function solveReadings(readings: Reading[]): ParsedLabel {
    const kcals = readings
        .map((reading) => reading.kcal)
        .filter((value): value is number => value !== undefined);
    const kcal =
        kcals.length === 0
            ? undefined
            : kcals.sort((a, b) => a - b)[Math.floor(kcals.length / 2)];
    const basis = readings.some((r) => r.basis === '100g')
        ? '100g'
        : (readings.find((r) => r.basis !== 'unknown')?.basis ?? 'unknown');

    const merged: Partial<Record<NutrientKey, Candidate[]>> = {};
    for (const key of NUTRIENTS) {
        const byValue = new Map<number, Candidate & { votes: number }>();

        for (const reading of readings) {
            for (const candidate of reading.candidates[key] ?? []) {
                const known = byValue.get(candidate.value);

                byValue.set(
                    candidate.value,
                    known
                        ? {
                              ...known,
                              cost: Math.min(known.cost, candidate.cost),
                              repaired: known.repaired && candidate.repaired,
                              votes: known.votes + 1,
                          }
                        : { ...candidate, votes: 1 },
                );
            }
        }

        const list = [...byValue.values()].map((candidate) => ({
            value: candidate.value,
            cost: candidate.cost - Math.min(0.9, 0.3 * (candidate.votes - 1)),
            repaired: candidate.repaired,
        }));

        if (list.length > 0) merged[key] = list;
    }

    const keys = NUTRIENTS.filter((key) => merged[key] !== undefined);
    let best: {
        cost: number;
        pick: Partial<Record<NutrientKey, Candidate>>;
    } | null = null;

    const search = (
        index: number,
        pick: Partial<Record<NutrientKey, Candidate>>,
        cost: number,
    ) => {
        if (index === keys.length) {
            const values = Object.fromEntries(
                Object.entries(pick).map(([key, candidate]) => [
                    key,
                    candidate.value,
                ]),
            );
            const total = cost + inconsistency(values, kcal);

            if (best === null || total < best.cost)
                best = { cost: total, pick: { ...pick } };

            return;
        }

        const key = keys[index];
        for (const candidate of merged[key] ?? []) {
            pick[key] = candidate;
            search(index + 1, pick, cost + candidate.cost);
        }
        delete pick[key];
    };
    search(0, {}, 0);

    const values: LabelValues = {};
    const repaired: LabelKey[] = [];
    const deduced: LabelKey[] = [];

    if (kcal !== undefined) values.kcal = kcal;

    for (const key of keys) {
        const choice = (
            best as { pick: Partial<Record<NutrientKey, Candidate>> } | null
        )?.pick[key];

        if (choice === undefined) continue;

        values[key] = Math.round(choice.value * 100) / 100;
        if (choice.repaired) repaired.push(key);
    }

    // One of protein / carbohydrates / fat is printed but unreadable: the calories give it back.
    const energyKeys = ['protein', 'carbs', 'fat'] as const;
    const unreadable = energyKeys.filter(
        (key) =>
            values[key] === undefined &&
            readings.some((reading) => reading.seen.has(key)) &&
            !readings.some((reading) => reading.belowLimit?.has(key)),
    );

    if (kcal !== undefined && unreadable.length === 1) {
        const missing = unreadable[0];
        const known = energyKeys.filter((key) => key !== missing);

        if (known.every((key) => values[key] !== undefined)) {
            const rest =
                kcal -
                known.reduce(
                    (sum, key) =>
                        sum + (key === 'fat' ? 9 : 4) * (values[key] ?? 0),
                    0,
                ) -
                2 * (values.fiber ?? 0);
            const estimate =
                Math.round((rest / (missing === 'fat' ? 9 : 4)) * 10) / 10;

            if (estimate >= 0 && estimate <= 100) {
                values[missing] = estimate;
                repaired.push(missing);
                deduced.push(missing);
            }
        }
    }

    return {
        values,
        found: Object.keys(values) as LabelKey[],
        repaired,
        deduced,
        converted: [],
        warnings: [],
        basis,
    };
}

export function parseNutritionLabel(text: string): ParsedLabel {
    return parseNutritionLabels([text]);
}

/** French warnings about values that cannot all be right; never blocking. */
export function checkNutritionConsistency(v: LabelValues): string[] {
    const warnings: string[] = [];
    const {
        protein,
        carbs,
        fat,
        sugars,
        saturated_fat: saturated,
        fiber,
        kcal,
    } = v;

    if ((protein ?? 0) + (carbs ?? 0) + (fat ?? 0) > 100) {
        warnings.push(
            'Protéines, glucides et lipides dépassent 100 g pour 100 g.',
        );
    }
    if ((v.salt ?? 0) > 10) {
        warnings.push('Le sel paraît très élevé : vérifiez la virgule.');
    }
    if (sugars !== undefined && carbs !== undefined && sugars > carbs) {
        warnings.push('Les sucres dépassent les glucides.');
    }
    if (saturated !== undefined && fat !== undefined && saturated > fat) {
        warnings.push('Les graisses saturées dépassent les lipides.');
    }
    if (
        kcal !== undefined &&
        protein !== undefined &&
        carbs !== undefined &&
        fat !== undefined
    ) {
        const expected = 4 * protein + 4 * carbs + 9 * fat + 2 * (fiber ?? 0);
        const gap = Math.abs(kcal - expected);

        if (gap > 40 && gap > expected * 0.25) {
            warnings.push(
                `Les calories (${kcal}) s'écartent de ce que donnent les macros (environ ${Math.round(expected)}).`,
            );
        }
    }

    return warnings;
}

/** A warning when the label does not clearly give values per 100 g, or null when it does. */
export function basisNote(parsed: ParsedLabel): string | null {
    if (parsed.basis === '100g') {
        return null;
    }

    return parsed.basis === 'portion'
        ? 'Ce tableau semble donner des valeurs par portion : convertissez-les pour 100 g avant d’enregistrer.'
        : 'Impossible de confirmer que ces valeurs sont pour 100 g : vérifiez-les avant d’enregistrer.';
}
