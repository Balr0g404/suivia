import { describe, expect, it } from 'vite-plus/test';
import {
    basisNote,
    checkNutritionConsistency,
    parseNutritionLabel,
} from './nutrition-label';

const FRENCH = `
Informations nutritionnelles
Pour 100 g
Valeur énergétique 1046 kJ / 250 kcal
Matières grasses 12 g
dont acides gras saturés 5,1 g
Glucides 28 g
dont sucres 9,5 g
Fibres alimentaires 2,3 g
Protéines 6,4 g
Sel 1,1 g
`;

describe('parseNutritionLabel', () => {
    it('reads a standard French table per 100 g', () => {
        const result = parseNutritionLabel(FRENCH);

        expect(result.basis).toBe('100g');
        expect(result.values).toEqual({
            kcal: 250,
            fat: 12,
            saturated_fat: 5.1,
            carbs: 28,
            sugars: 9.5,
            fiber: 2.3,
            protein: 6.4,
            salt: 1.1,
        });
        expect(result.found).toHaveLength(8);
    });

    it('takes the per-100 g column when a per-portion column follows', () => {
        const text = `
Pour 100 g | Par portion (30 g)
Énergie 1046 kJ / 250 kcal 314 kJ / 75 kcal
Matières grasses 12 g 3,6 g
Glucides 28 g 8,4 g
dont sucres 9,5 g 2,9 g
Protéines 6,4 g 1,9 g
Sel 1,1 g 0,33 g`;

        const { values, basis } = parseNutritionLabel(text);

        expect(basis).toBe('100g');
        expect(values).toMatchObject({
            kcal: 250,
            fat: 12,
            carbs: 28,
            sugars: 9.5,
            protein: 6.4,
            salt: 1.1,
        });
    });

    it('takes the second column when the portion column comes first', () => {
        const text = `
Par portion (30 g) | Pour 100 g
Matières grasses 3,6 g 12 g
Sel 0,33 g 1,1 g`;

        expect(parseNutritionLabel(text).values).toMatchObject({
            fat: 12,
            salt: 1.1,
        });
    });

    it('converts kJ to kcal when only kJ is printed', () => {
        expect(
            parseNutritionLabel('Energie 1046 kJ\nSel 1 g').values.kcal,
        ).toBe(250);
    });

    it('leaves out nutrients that are not on the label', () => {
        const { values, found } = parseNutritionLabel(
            'Valeur énergétique 52 kcal\nGlucides 12 g\nProtéines 0,3 g',
        );

        expect(values).toEqual({ kcal: 52, carbs: 12, protein: 0.3 });
        expect(found).not.toContain('fiber');
    });

    it('ignores values announced with a less-than sign', () => {
        const { values, found } = parseNutritionLabel(
            'Matières grasses 3 g\nSel < 0,01 g',
        );

        expect(values.salt).toBeUndefined();
        expect(found).not.toContain('salt');
        expect(values.fat).toBe(3);
    });

    it('survives common OCR noise', () => {
        const noisy =
            'Matières grasses l2 g\nGlucides 2B g\nSel O,5 g\nProtéines 6.4g';

        const { values } = parseNutritionLabel(noisy);

        expect(values.fat).toBe(12);
        expect(values.carbs).toBeUndefined();
        expect(values.salt).toBe(0.5);
        expect(values.protein).toBe(6.4);
    });

    it('reads English labels', () => {
        const text = `Nutrition facts per 100 g
Energy 1046 kJ / 250 kcal
Fat 12 g
of which saturates 5.1 g
Carbohydrate 28 g
of which sugars 9.5 g
Fibre 2.3 g
Protein 6.4 g
Salt 1.1 g`;

        expect(parseNutritionLabel(text).values).toEqual({
            kcal: 250,
            fat: 12,
            saturated_fat: 5.1,
            carbs: 28,
            sugars: 9.5,
            fiber: 2.3,
            protein: 6.4,
            salt: 1.1,
        });
    });

    it('does not mistake saturated fat or sugars for fat or carbohydrates', () => {
        const { values } = parseNutritionLabel(
            'dont acides gras saturés 5,1 g\ndont sucres 9,5 g',
        );

        expect(values).toEqual({ saturated_fat: 5.1, sugars: 9.5 });
    });

    it('recovers a trailing "g" misread as 9 when the number is otherwise impossible', () => {
        expect(parseNutritionLabel('Glucides 289').values).toEqual({
            carbs: 28,
        });
    });

    it('handles the text Tesseract really produced from a rendered table', () => {
        const real =
            'Informations nutritionnelles\n\nPour 100 g\n\nValeur énergétique 1046 kJ / 250 kcal\nMatières grasses 12g\n\ndont acides gras saturés 5,1 g\nGlucides 289\n\ndont sucres 9,5g\n\nFibres alimentaires 2,3g\n\nProtéines 6,4g\n\nSel 11g\n';

        const { values } = parseNutritionLabel(real);

        expect(values).toMatchObject({
            kcal: 250,
            fat: 12,
            saturated_fat: 5.1,
            carbs: 28,
            sugars: 9.5,
            fiber: 2.3,
            protein: 6.4,
        });
        expect(checkNutritionConsistency(values)).toContainEqual(
            expect.stringContaining('sel'),
        );
    });

    it('drops impossible values', () => {
        expect(
            parseNutritionLabel('Glucides 280 g').values.carbs,
        ).toBeUndefined();
    });

    it('returns nothing for unrelated text', () => {
        expect(parseNutritionLabel('Bonjour le monde')).toEqual({
            values: {},
            found: [],
            repaired: [],
            deduced: [],
            converted: [],
            warnings: [],
            basis: 'unknown',
        });
    });
});

describe('checkNutritionConsistency', () => {
    it('is silent for a coherent table', () => {
        expect(
            checkNutritionConsistency(parseNutritionLabel(FRENCH).values),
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
        const warnings = checkNutritionConsistency({
            carbs: 10,
            sugars: 12,
            fat: 5,
            saturated_fat: 6,
        });

        expect(warnings).toHaveLength(2);
    });

    it('warns when calories do not match the macros', () => {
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
        expect(basisNote(parseNutritionLabel(FRENCH))).toBeNull();
    });

    it('warns when the label only gives per-portion values', () => {
        const parsed = parseNutritionLabel(
            'Par portion (30 g)\nGlucides 18 g\nÉnergie 120 kcal',
        );

        expect(basisNote(parsed)).toContain('portion');
    });

    it('warns when the basis cannot be told', () => {
        expect(basisNote(parseNutritionLabel('Glucides 18 g'))).toContain(
            '100 g',
        );
    });
});
