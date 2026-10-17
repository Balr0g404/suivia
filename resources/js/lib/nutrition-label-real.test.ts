import { describe, expect, it } from 'vite-plus/test';
import fixtures from './fixtures/heinz-ocr.json';
import { parseNutritionLabel, parseNutritionLabels } from './nutrition-label';
import type { LabelKey } from './nutrition-label';

// What the Heinz sauce label really says (per 100 g), and what Tesseract really read from a phone photo
// of it under several preprocessings: first letters cut, decimal commas lost, "g" read as 9 or 0.
const TRUTH: Record<LabelKey, number> = {
    kcal: 73,
    fat: 3.5,
    saturated_fat: 0.4,
    carbs: 9.3,
    sugars: 6,
    protein: 1.1,
    salt: 0.91,
    fiber: 0,
};
const texts = Object.entries(fixtures as Record<string, string>);

// The two passes the app really runs: grayscale + contrast, with two page-segmentation modes. The other
// preprocessings in the fixture were measured and rejected (they misread digits more often).
const APP_PASSES = texts.filter(([name]) => name.startsWith('A current'));

describe('real OCR output of a phone photo', () => {
    it('has the two app passes in the fixture', () => {
        expect(APP_PASSES).toHaveLength(2);
    });

    it.each(APP_PASSES)('%s: every value returned is right', (_name, text) => {
        const { values } = parseNutritionLabel(text);

        for (const [key, value] of Object.entries(values)) {
            expect(value, key).toBe(TRUTH[key as LabelKey]);
        }
    });

    it.each(texts)('%s: reads the calories', (_name, text) => {
        expect(parseNutritionLabel(text).values.kcal).toBe(73);
    });

    it('rebuilds the whole table from the two app passes together', () => {
        const parsed = parseNutritionLabels(APP_PASSES.map(([, text]) => text));

        expect(parsed.values).toEqual({
            kcal: 73,
            fat: 3.5,
            saturated_fat: 0.4,
            carbs: 9.3,
            sugars: 6,
            protein: 1.1,
            salt: 0.91,
        });
        expect(parsed.basis).toBe('100g');
        expect(parsed.deduced).toEqual(['protein']);
    });
});

describe('lost commas and misread units', () => {
    const KCAL = 'Énergie 305 kJ / 73 kcal\n';

    it('repairs a lost decimal comma with the calories as a witness', () => {
        const { values, repaired } = parseNutritionLabel(
            `${KCAL}Matières grasses 359\nGlucides 939\nProtéines 11g`,
        );

        expect(values).toMatchObject({ fat: 3.5, carbs: 9.3, protein: 1.1 });
        expect(repaired).toEqual(
            expect.arrayContaining(['fat', 'carbs', 'protein']),
        );
    });

    it('reads a leading zero as a decimal', () => {
        expect(
            parseNutritionLabel('Sel 091g\ndont acides gras saturés 04g')
                .values,
        ).toEqual({
            salt: 0.91,
            saturated_fat: 0.4,
        });
    });

    it('prefers one decimal over two for nutrients other than salt', () => {
        expect(
            parseNutritionLabel(`${KCAL}dont acides gras saturés 049`).values
                .saturated_fat,
        ).toBe(0.4);
    });

    it('does not guess a lost comma without calories to check against', () => {
        expect(
            parseNutritionLabel('Glucides 280 g').values.carbs,
        ).toBeUndefined();
        expect(parseNutritionLabel('Sel 11g').values.salt).toBe(11);
    });

    it('reads calories printed with OCR damage', () => {
        expect(
            parseNutritionLabel('Energie 305 kd / 73 keal').values.kcal,
        ).toBe(73);
        expect(
            parseNutritionLabel('Energie 1046 kJ / 250 kcai').values.kcal,
        ).toBe(250);
    });

    it('matches labels whose first letters were cut off', () => {
        const { values } = parseNutritionLabel(
            'nergie 73 kcal\nlucides 9,3 g\nrotéines 1,1 g\nlont sucres 6,0 g',
        );

        expect(values).toEqual({
            kcal: 73,
            carbs: 9.3,
            protein: 1.1,
            sugars: 6,
        });
    });
});
