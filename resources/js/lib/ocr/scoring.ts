import type { LabelKey, ParsedLabel } from '@/lib/nutrition-label';

export type TruthValues = Partial<Record<LabelKey, number>>;

export type LabelScore = {
    right: LabelKey[];
    wrong: LabelKey[];
    missing: LabelKey[];
    extra: LabelKey[];
};

type Scored = Pick<ParsedLabel, 'values'> & { converted?: LabelKey[] };

const TOLERANCE = 0.005;
const CONVERTED_TOLERANCE = 0.02;

/**
 * Compares what the scanner filled with the values printed on the label. A flag such as "repaired" or
 * "deduced" never excuses a wrong value; a value filled where the truth has none counts as extra.
 */
export function scoreLabel(parsed: Scored, truth: TruthValues): LabelScore {
    const score: LabelScore = { right: [], wrong: [], missing: [], extra: [] };
    const converted = new Set(parsed.converted ?? []);
    const keys = new Set([
        ...(Object.keys(truth) as LabelKey[]),
        ...(Object.keys(parsed.values) as LabelKey[]),
    ]);

    for (const key of keys) {
        const expected = truth[key];
        const value = parsed.values[key];

        if (expected === undefined) {
            if (value !== undefined) score.extra.push(key);
        } else if (value === undefined) {
            score.missing.push(key);
        } else {
            const allowed = converted.has(key)
                ? Math.abs(expected) * CONVERTED_TOLERANCE
                : TOLERANCE;

            (Math.abs(value - expected) <= allowed + 1e-9
                ? score.right
                : score.wrong
            ).push(key);
        }
    }

    return score;
}

export function summarize(scores: LabelScore[]): {
    right: number;
    wrong: number;
    missing: number;
    total: number;
    rightPct: number;
    wrongPct: number;
} {
    let right = 0;
    let wrong = 0;
    let missing = 0;

    for (const score of scores) {
        right += score.right.length;
        wrong += score.wrong.length + score.extra.length;
        missing += score.missing.length;
    }

    const total = scores.reduce(
        (sum, score) =>
            sum +
            score.right.length +
            score.wrong.length +
            score.missing.length,
        0,
    );
    const pct = (count: number) =>
        total === 0 ? 0 : Math.round((100 * count) / total);

    return {
        right,
        wrong,
        missing,
        total,
        rightPct: pct(right),
        wrongPct: pct(wrong),
    };
}
