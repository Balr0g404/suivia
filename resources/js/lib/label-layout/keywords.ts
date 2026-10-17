import type { LabelKey } from '@/lib/nutrition-label';

export function normalize(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase();
}

export function levenshtein(a: string, b: string): number {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);

    for (let i = 1; i <= a.length; i++) {
        let previous = row[0];
        row[0] = i;

        for (let j = 1; j <= b.length; j++) {
            const saved = row[j];
            row[j] = Math.min(
                row[j] + 1,
                row[j - 1] + 1,
                previous + (a[i - 1] === b[j - 1] ? 0 : 1),
            );
            previous = saved;
        }
    }

    return row[b.length];
}

/** Accent-free stems of the nutrient names in the languages found on French, Belgian and Nordic packs. */
const STEMS: [LabelKey, string[]][] = [
    [
        'saturated_fat',
        [
            'satures',
            'saturee',
            'saturated',
            'saturates',
            'verzadigde',
            'gesattigte',
            'mattede',
            'mattat',
            'saturadas',
            'saturados',
            'saturi',
        ],
    ],
    [
        'sugars',
        [
            'sucres',
            'sucre',
            'sugars',
            'sugar',
            'suikers',
            'zucker',
            'sukkerarter',
            'sockerarter',
            'azucares',
            'zuccheri',
            'acucares',
        ],
    ],
    [
        'fiber',
        [
            'fibres',
            'fibre',
            'fiber',
            'fibers',
            'vezels',
            'ballaststoffe',
            'kostfibre',
            'fibrer',
            'fibra',
            'fibras',
        ],
    ],
    [
        'fat',
        [
            'grasses',
            'lipides',
            'fat',
            'vetten',
            'fett',
            'fedt',
            'grasa',
            'grassi',
            'gorduras',
        ],
    ],
    [
        'carbs',
        [
            'glucides',
            'carbohydrates',
            'carbohydrate',
            'koolhydraten',
            'kohlenhydrate',
            'kulhydrat',
            'kolhydrat',
            'hidratos',
            'carboidrati',
            'carbohidratos',
        ],
    ],
    [
        'protein',
        [
            'proteines',
            'proteine',
            'protein',
            'proteins',
            'eiwitten',
            'eiweiss',
            'eiweis',
            'proteiner',
            'proteinas',
        ],
    ],
    ['salt', ['sel', 'salt', 'zout', 'salz', 'sale']],
    [
        'kcal',
        ['energie', 'energy', 'brennwert', 'energi', 'energia', 'energetique'],
    ],
];

/** Words that say the line is about something else (unsaturated fats, omega 3...). */
const EXCLUDED = [
    'insatures',
    'insature',
    'ungesattigte',
    'onverzadigde',
    'unsaturated',
    'monounsaturated',
    'polyunsaturated',
    'omega',
    'poly',
    'mono',
];

/** How well a word matches a stem, from 0 (not at all) to 1 (exactly). */
function wordScore(word: string, stem: string): number {
    if (word === stem) return 1;
    if (stem.length <= 3) return 0;

    const distance = levenshtein(word, stem);

    if (stem.length <= 5)
        return word.length >= stem.length && distance <= 1 ? 0.9 : 0;
    if (word.length >= stem.length && word.includes(stem)) return 0.95;

    const similarity = 1 - distance / Math.max(word.length, stem.length);

    return word.length >= 5 && similarity >= 0.7 ? similarity : 0;
}

/**
 * Which nutrient a label cell names ("kcal" stands for the energy line), or null. Tolerates the OCR
 * damage seen on real photos: cut-off first letters, glued words, a few wrong characters.
 */
export function keywordFor(text: string): LabelKey | null {
    return keywordMatch(text)?.key ?? null;
}

/** Like keywordFor, with how sure the match is: 0.9 and above is an exact or near-exact word, below is a fuzzy guess. */
export function keywordMatch(
    text: string,
): { key: LabelKey; score: number } | null {
    const normalized = normalize(text);

    if (normalized.length === 0 || normalized.length > 90) return null;
    if (
        (normalized.match(/[,;]/g) ?? []).length > 2 ||
        /^ingredients?\b/.test(normalized)
    )
        return null;

    const words = normalized
        .split(/[^a-z]+/)
        .filter((word) => word.length >= 2);

    if (words.some((word) => EXCLUDED.some((stem) => word.includes(stem))))
        return null;

    let best: { key: LabelKey; score: number } | null = null;

    for (const [key, stems] of STEMS) {
        const score = Math.max(
            0,
            ...words.flatMap((word) =>
                stems.map((stem) => wordScore(word, stem)),
            ),
        );

        if (score > 0 && (best === null || score > best.score))
            best = { key, score };
    }

    if (best) return best;

    return words.length === 1 && ['se', 'el'].includes(words[0])
        ? { key: 'salt', score: 0.75 }
        : null;
}
