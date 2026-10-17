import { describe, expect, it } from 'vite-plus/test';
import { scoreLabel, summarize } from './scoring';

const parsed = (
    values: Record<string, number>,
    extra: {
        converted?: string[];
        repaired?: string[];
        deduced?: string[];
    } = {},
) => ({ values, ...extra }) as Parameters<typeof scoreLabel>[0];

describe('scoreLabel', () => {
    it('counts an equal value as right', () => {
        expect(scoreLabel(parsed({ kcal: 365 }), { kcal: 365 })).toEqual({
            right: ['kcal'],
            wrong: [],
            missing: [],
            extra: [],
        });
    });

    it('allows 0.005 of tolerance on a value read directly', () => {
        expect(
            scoreLabel(parsed({ fat: 17.804 }), { fat: 17.8 }).right,
        ).toEqual(['fat']);
        expect(
            scoreLabel(parsed({ fat: 17.806 }), { fat: 17.8 }).wrong,
        ).toEqual(['fat']);
    });

    it('allows 2 % on a value converted from a portion, and only for those keys', () => {
        const truth = { carbs: 3, protein: 8.3 };

        expect(
            scoreLabel(
                parsed({ carbs: 3.04, protein: 8.5 }, { converted: ['carbs'] }),
                truth,
            ),
        ).toMatchObject({ right: ['carbs'], wrong: ['protein'] });
        expect(
            scoreLabel(parsed({ carbs: 3.1 }, { converted: ['carbs'] }), {
                carbs: 3,
            }).wrong,
        ).toEqual(['carbs']);
    });

    it('lists truth keys without a value as missing', () => {
        expect(scoreLabel(parsed({}), { salt: 1.2 }).missing).toEqual(['salt']);
    });

    it('counts a filled value that is absent from the truth as extra', () => {
        expect(scoreLabel(parsed({ sugars: 0.5 }), { kcal: 10 }).extra).toEqual(
            ['sugars'],
        );
    });

    it('does not excuse a wrong value because it was flagged', () => {
        const score = scoreLabel(
            parsed({ fat: 9 }, { repaired: ['fat'], deduced: ['fat'] }),
            { fat: 3.5 },
        );

        expect(score.wrong).toEqual(['fat']);
    });

    it('treats a true zero as a real value', () => {
        expect(scoreLabel(parsed({ carbs: 0 }), { carbs: 0 }).right).toEqual([
            'carbs',
        ]);
        expect(scoreLabel(parsed({}), { carbs: 0 }).missing).toEqual(['carbs']);
    });
});

describe('summarize', () => {
    it('computes percentages over the truth values, extras counting as wrong', () => {
        const a = scoreLabel(parsed({ kcal: 100, fat: 1 }), {
            kcal: 100,
            fat: 2,
            salt: 1,
        });
        const b = scoreLabel(parsed({ kcal: 50, sugars: 4 }), { kcal: 50 });

        expect(summarize([a, b])).toEqual({
            right: 2,
            wrong: 2,
            missing: 1,
            total: 4,
            rightPct: 50,
            wrongPct: 50,
        });
    });

    it('is empty-safe', () => {
        expect(summarize([])).toMatchObject({
            total: 0,
            rightPct: 0,
            wrongPct: 0,
        });
    });
});
