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
    basis: '100g' | 'portion' | 'unknown';
};

/** Order matters: a line is attributed to the first nutrient whose pattern matches. */
const LINES: [NutrientKey, RegExp][] = [
    ['saturated_fat', /satur/],
    ['sugars', /sucre|sugar/],
    ['fiber', /fibre|fiber/],
    ['fat', /mati[eè]res?\s+grasses?|lipides?|\bfat\b/],
    ['carbs', /glucides?|carbohydrates?/],
    ['protein', /prot[eé]ines?|protein/],
    ['salt', /\bsel\b|\bsalt\b/],
];

const NUMBER = /(<\s*)?([lI|]?\d+(?:[.,]\d+)?)\s*(mg|g|kcal|kj)?(?![a-z0-9])/gi;

function cleanLine(line: string): string {
    return line
        .replace(/(?<=\d)O(?=[\d.,\s]|$)/g, '0')
        .replace(/\bO(?=[.,]?\d)/g, '0')
        .replace(/(?<=\d)\s+(?=\d{3}\b)/g, '');
}

function toNumber(token: string): number {
    return Number(token.replace(/^[lI|]/, '1').replace(',', '.'));
}

/** Numbers of a line, in reading order, each with its unit; values after "<" are skipped. */
function numbersOf(
    line: string,
): { value: number; unit: string; lessThan: boolean; raw: string }[] {
    const numbers = [];

    for (const match of line.matchAll(NUMBER)) {
        const unit = (match[3] ?? '').toLowerCase();
        let value = toNumber(match[2]);

        if (unit === 'mg') value /= 1000;
        numbers.push({
            value,
            unit,
            lessThan: Boolean(match[1]),
            raw: match[2],
        });
    }

    return numbers;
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
    const kcal = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*kcal/gi)].map((match) =>
        toNumber(match[1]),
    );
    const index = portionFirst && kcal.length > 1 ? 1 : 0;

    if (kcal[index] !== undefined) {
        return kcal[index] <= 900 ? Math.round(kcal[index]) : undefined;
    }

    const kj = [...text.matchAll(/(\d{1,3}(?:[\s ]?\d{3})*|\d+)\s*kj/gi)].map(
        (match) => Number(match[1].replace(/[\s ]/g, '')),
    );
    const value = kj[portionFirst && kj.length > 1 ? 1 : 0];

    return value === undefined ? undefined : Math.round(value / 4.184);
}

export function parseNutritionLabel(text: string): ParsedLabel {
    const { basis, portionFirst } = detectBasis(text);
    const values: LabelValues = {};

    const kcal = energyOf(text, portionFirst);
    if (kcal !== undefined && kcal <= 900) {
        values.kcal = kcal;
    }

    for (const raw of text.split(/\r?\n/)) {
        const line = cleanLine(raw);
        const lower = line.toLowerCase();
        const key = LINES.find(([, pattern]) => pattern.test(lower))?.[0];

        if (key === undefined || values[key] !== undefined) continue;

        const numbers = numbersOf(line).filter(
            (number) => number.unit === 'g' || number.unit === '',
        );
        const chosen = numbers[portionFirst && numbers.length > 1 ? 1 : 0];

        if (chosen === undefined || chosen.lessThan) continue;

        // A "g" read as "9" glues itself to the number: 289 is 28 g. Only tried when the number is impossible.
        const value =
            chosen.value > 100 && chosen.unit === '' && chosen.raw.endsWith('9')
                ? toNumber(chosen.raw.slice(0, -1))
                : chosen.value;

        if (value > 100) continue;

        values[key] = Math.round(value * 100) / 100;
    }

    return { values, found: Object.keys(values) as LabelKey[], basis };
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
