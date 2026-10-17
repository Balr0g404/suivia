import { describe, expect, it } from 'vite-plus/test';
import {
    basisNote,
    checkNutritionConsistency,
    solveReadings,
} from './nutrition-label';
import type { Candidate, NutrientKey, Reading } from './nutrition-label';
import type { ParsedLabel } from './nutrition-label';

const parsed = (basis: ParsedLabel['basis']): ParsedLabel => ({
    values: {},
    found: [],
    repaired: [],
    deduced: [],
    converted: [],
    warnings: [],
    basis,
});

describe('checkNutritionConsistency', () => {
    it('is silent for a coherent table', () => {
        expect(
            checkNutritionConsistency({
                kcal: 250,
                fat: 12,
                saturated_fat: 5.1,
                carbs: 28,
                sugars: 9.5,
                fiber: 2.3,
                protein: 6.4,
                salt: 1.1,
            }),
        ).toEqual([]);
    });

    it('warns when macros exceed 100 g', () => {
        expect(
            checkNutritionConsistency({
                protein: 60,
                carbs: 40,
                fat: 20,
                kcal: 700,
            }),
        ).toContainEqual(expect.stringContaining('100 g'));
    });

    it('warns when sugars exceed carbohydrates and saturates exceed fat', () => {
        expect(
            checkNutritionConsistency({
                carbs: 10,
                sugars: 12,
                fat: 5,
                saturated_fat: 6,
            }),
        ).toHaveLength(2);
    });

    it('warns when the calories do not match the macros', () => {
        expect(
            checkNutritionConsistency({
                protein: 10,
                carbs: 10,
                fat: 10,
                kcal: 600,
            }).length,
        ).toBeGreaterThan(0);
        expect(
            checkNutritionConsistency({
                protein: 10,
                carbs: 10,
                fat: 10,
                kcal: 170,
            }),
        ).toEqual([]);
    });

    it('warns about implausible values such as a lost decimal comma', () => {
        expect(checkNutritionConsistency({ salt: 11 })).toContainEqual(
            expect.stringContaining('sel'),
        );
        expect(checkNutritionConsistency({ salt: 1.1 })).toEqual([]);
    });
});

describe('basisNote', () => {
    it('is silent for a per-100 g table', () => {
        expect(basisNote(parsed('100g'))).toBeNull();
    });

    it('warns when the label only gives per-portion values', () => {
        expect(basisNote(parsed('portion'))).toContain('portion');
    });

    it('warns when the basis cannot be told', () => {
        expect(basisNote(parsed('unknown'))).toContain('100 g');
    });
});

describe('solveReadings', () => {
    const candidate = (value: number): Candidate => ({
        value,
        cost: 0,
        repaired: false,
    });
    const reading = (
        kcal: number,
        candidates: Partial<Record<NutrientKey, Candidate[]>>,
    ): Reading => ({
        kcal,
        seen: new Set(),
        belowLimit: new Set(),
        basis: '100g',
        candidates,
    });

    it('drops a lone value that cannot be true with the calories', () => {
        const result = solveReadings([
            reading(42, { fat: [candidate(18)], carbs: [candidate(10.6)] }),
        ]);

        expect(result.values.fat).toBeUndefined();
        expect(result.values.carbs).toBe(10.6);
    });

    it('keeps a lone value that fits the calories', () => {
        const result = solveReadings([
            reading(73, { fat: [candidate(3.5)], carbs: [candidate(9.3)] }),
        ]);

        expect(result.values).toMatchObject({ fat: 3.5, carbs: 9.3 });
    });

    it('keeps sugars above carbohydrates out', () => {
        const result = solveReadings([
            reading(200, { carbs: [candidate(3)], sugars: [candidate(30)] }),
        ]);

        expect(result.values.sugars).toBeUndefined();
    });
});
