import { describe, expect, it } from 'vite-plus/test';
import { budgetRow, dosesRow, weightRow } from './dashboard';
import { formatNumber } from './nutrition';

const budget = (kcal: number | null, consumed: number) => ({
    kcal,
    consumed,
    remaining: kcal === null ? null : kcal - consumed,
    ratio: kcal === null ? null : consumed / kcal,
    status: 'under' as const,
});

describe('budgetRow', () => {
    it('says what is left', () => {
        expect(budgetRow(budget(2000, 793))).toEqual({
            value: formatNumber(1207),
            unit: `kcal restantes sur ${formatNumber(2000)}`,
        });
    });

    it('says by how much the budget is exceeded', () => {
        expect(budgetRow(budget(2000, 2150))).toEqual({
            value: '150',
            unit: `kcal au-dessus du budget de ${formatNumber(2000)}`,
        });
    });

    it('has nothing left when the budget is exactly used', () => {
        expect(budgetRow(budget(2000, 2000))).toEqual({
            value: '0',
            unit: `kcal restantes sur ${formatNumber(2000)}`,
        });
    });

    it('says what was eaten without a budget', () => {
        expect(budgetRow(budget(null, 793))).toEqual({
            value: '793',
            unit: 'kcal consommées',
        });
    });
});

describe('dosesRow', () => {
    const doses = (
        taken: number,
        expected: number,
        pending: number,
        skipped = 0,
    ) => ({ taken, expected, pending, skipped });

    it.each([
        [
            'what is left to take',
            doses(0, 2, 2),
            '0 / 2',
            'prises, 2 à prendre',
        ],
        ['nothing more when all is taken', doses(2, 2, 0), '2 / 2', 'prises'],
        ['a single dose', doses(0, 1, 1), '0 / 1', 'prise, 1 à prendre'],
        ['one skipped dose', doses(1, 2, 0, 1), '1 / 2', 'prises, 1 sautée'],
        ['skipped doses', doses(0, 2, 0, 2), '0 / 2', 'prises, 2 sautées'],
        [
            'pending and skipped doses',
            doses(1, 3, 1, 1),
            '1 / 3',
            'prises, 1 à prendre, 1 sautée',
        ],
    ])('says %s', (_, summary, value, unit) => {
        expect(dosesRow(summary)).toEqual({ value, unit });
    });

    it('has no row text when nothing is expected', () => {
        expect(dosesRow(doses(0, 0, 0))).toBeNull();
    });
});

describe('weightRow', () => {
    const weight = (days_ago: number, delta_kg: number | null) => ({
        date: '2026-12-31',
        weight_kg: 72.6,
        days_ago,
        delta_kg,
    });

    it.each([
        ['a first weighing', weight(0, null), 'kg, aujourd’hui'],
        ['a loss', weight(1, -0.2), 'kg, hier, −0,2 kg'],
        ['a gain', weight(31, 1.1), 'kg, il y a 31 jours, +1,1 kg'],
        ['no change', weight(0, 0), 'kg, aujourd’hui, stable'],
        [
            'a change that rounds to zero',
            weight(0, -0.04),
            'kg, aujourd’hui, stable',
        ],
    ])('describes %s', (_, latest, unit) => {
        expect(weightRow(latest)).toEqual({ value: '72,6', unit });
    });
});
