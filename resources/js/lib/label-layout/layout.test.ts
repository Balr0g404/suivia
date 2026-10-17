import { describe, expect, it } from 'vite-plus/test';
import type { OcrItem } from '@/lib/ocr/engine/types';
import { parseLabelItems } from './index';

const cell = (
    text: string,
    x0: number,
    y0: number,
    width = 110,
    height = 30,
): OcrItem => ({
    text,
    box: { x0, y0, x1: x0 + width, y1: y0 + height },
    confidence: 0.95,
});

/** One table row: a label on the left, then one value per column. */
const row = (y: number, label: string, ...values: string[]): OcrItem[] => [
    cell(label, 20, y, 300),
    ...values.map((value, column) => cell(value, 400 + column * 200, y, 110)),
];

const header = (...texts: string[]): OcrItem[] =>
    texts.map((text, column) => cell(text, 380 + column * 200, 100, 190));

const TABLE: OcrItem[] = [
    ...header('pour 100 g', 'pour 20 g (1 portion*)'),
    ...row(160, 'Énergie', '205 kcal', '41 kcal'),
    ...row(220, 'Matières grasses', '17,8 g', '3,6 g'),
    ...row(280, 'Dont acides gras saturés', '13,2 g', '2,6 g'),
    ...row(340, 'Glucides', '3,0 g', '0,6 g'),
    ...row(400, 'Dont sucres', '3,0 g', '0,6 g'),
    ...row(460, 'Protéines', '8,3 g', '1,7 g'),
    ...row(520, 'Sel', '1,2 g', '0,24 g'),
];

describe('parseLabelItems', () => {
    it('reads the per-100 g column of a two-column table', () => {
        const parsed = parseLabelItems(TABLE);

        expect(parsed.values).toEqual({
            kcal: 205,
            fat: 17.8,
            saturated_fat: 13.2,
            carbs: 3,
            sugars: 3,
            protein: 8.3,
            salt: 1.2,
        });
        expect(parsed.basis).toBe('100g');
        expect(parsed.converted).toEqual([]);
    });

    it('converts a portion-only table to per 100 g and says so', () => {
        const items = [
            ...header('pour 20 g'),
            ...row(160, 'Énergie', '41 kcal'),
            ...row(220, 'Matières grasses', '3,6 g'),
            ...row(280, 'Protéines', '1,7 g'),
            ...row(340, 'Sel', '0,24 g'),
        ];
        const parsed = parseLabelItems(items);

        expect(parsed.values.fat).toBe(18);
        expect(parsed.values.salt).toBe(1.2);
        expect(parsed.converted).toEqual(
            expect.arrayContaining(['fat', 'salt', 'protein', 'kcal']),
        );
        expect(parsed.warnings.join(' ')).toContain('portion');
    });

    it('leaves a "< x" value empty and keeps a real zero', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Énergie', '63 kcal'),
            ...row(220, 'Matières grasses', '< 0,5 g'),
            ...row(280, 'Glucides', '0 g'),
            ...row(340, 'Protéines', '9,1 g'),
        ]);

        expect(parsed.values.fat).toBeUndefined();
        expect(parsed.values.carbs).toBe(0);
        expect(parsed.values.protein).toBe(9.1);
    });

    it('takes the kcal printed on the line below the kilojoules', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            cell('Énergie', 20, 160, 300),
            cell('851 kJ /', 400, 160),
            cell('205 kcal', 400, 195),
            ...row(260, 'Matières grasses', '17,8 g'),
            ...row(320, 'Protéines', '8,3 g'),
        ]);

        expect(parsed.values.kcal).toBe(205);
    });

    it('reads the energy when kJ and kcal share one cell', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Énergie', '1510 kJ/365 kcal'),
            ...row(220, 'Matières grasses', '33 g'),
            ...row(280, 'Protéines', '17 g'),
        ]);

        expect(parsed.values.kcal).toBe(365);
    });

    it('attaches a value printed below its label', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Énergie', '63 kcal'),
            ...row(220, 'Protéines', '9,1 g'),
            cell('Sel / Zout', 20, 280, 300),
            cell('17,2 g', 400, 330),
        ]);

        expect(parsed.values.protein).toBe(9.1);
        expect(parsed.values.salt).toBe(17.2);
    });

    it('never reads a prepared column when another exists', () => {
        const parsed = parseLabelItems([
            ...header(
                'pour 100 g de poudre',
                'pour 100 ml de lait + poudre',
                'par portion de 210 ml',
            ),
            ...row(160, 'Énergie', '386 kcal', '72 kcal', '151 kcal'),
            ...row(220, 'Matières grasses', '3,6 g', '1,8 g', '3,7 g'),
            ...row(280, 'Protéines', '5,1 g', '3,6 g', '7,5 g'),
            ...row(340, 'Sel', '0,41 g', '0,14 g', '0,30 g'),
        ]);

        expect(parsed.values).toMatchObject({
            kcal: 386,
            fat: 3.6,
            protein: 5.1,
            salt: 0.41,
        });
    });

    it('warns when the values are per 100 ml', () => {
        const parsed = parseLabelItems([
            ...header('100 ml', '330 ml'),
            ...row(160, 'Énergie', '42 kcal', '139 kcal'),
            ...row(220, 'Glucides', '10,6 g', '35 g'),
            ...row(280, 'Dont sucres', '10,6 g', '35 g'),
        ]);

        expect(parsed.values.carbs).toBe(10.6);
        expect(parsed.warnings.join(' ')).toContain('100 ml');
    });

    it('warns and takes the first when several per-100 columns compete', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g', 'pour 100 g'),
            ...row(160, 'Énergie', '100 kcal', '200 kcal'),
            ...row(220, 'Matières grasses', '5 g', '10 g'),
            ...row(280, 'Protéines', '2 g', '4 g'),
        ]);

        expect(parsed.values.fat).toBe(5);
        expect(parsed.warnings.join(' ')).toContain('Plusieurs colonnes');
    });

    it('gives the region of the table', () => {
        const parsed = parseLabelItems([
            cell('Fabriqué en France', 20, 20, 400),
            ...TABLE,
            cell('A consommer avant', 20, 800, 400),
        ]);

        expect(parsed.table?.y0).toBeLessThanOrEqual(160);
        expect(parsed.table?.y1).toBeGreaterThanOrEqual(550);
        expect(parsed.table?.y1).toBeLessThan(800);
    });

    it('reads running text without a table', () => {
        const parsed = parseLabelItems([
            cell(
                'Valeurs nutritionnelles moyennes pour 100g: Energie: 1348 kJ (324 kcal); Matières grasses: 24g; dont acides gras saturés: 17g; Glucides: 0g; dont sucres: 0g; Protéines: 26g; sel 2,6g',
                20,
                100,
                1800,
            ),
        ]);

        expect(parsed.values).toEqual({
            kcal: 324,
            fat: 24,
            saturated_fat: 17,
            carbs: 0,
            sugars: 0,
            protein: 26,
            salt: 2.6,
        });
    });

    it('finds nothing in ordinary text', () => {
        const parsed = parseLabelItems([
            cell(
                'Ingrédients : lait et crème pasteurisés, protéines du lait, sel.',
                20,
                20,
                900,
            ),
            cell('A consommer de préférence avant le 18-10-26', 20, 80, 900),
        ]);

        expect(parsed.found).toEqual([]);
    });

    it('reads the rows by position when their labels are unreadable', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Eerge', '386 kcal'),
            ...row(220, 'Matères ge', '3,6 g'),
            ...row(280, 'dr idg', '1,6 g'),
            ...row(340, 'Gide', '78,9 g'),
            ...row(400, 'dosue', '75,1 g'),
            ...row(460, 'Fbesalientaires', '7,7 g'),
            ...row(520, 'Artins', '5,1 g'),
            ...row(580, 'e', '0,41 g'),
        ]);

        expect(parsed.values).toEqual({
            kcal: 386,
            fat: 3.6,
            saturated_fat: 1.6,
            carbs: 78.9,
            sugars: 75.1,
            fiber: 7.7,
            protein: 5.1,
            salt: 0.41,
        });
    });

    it('ignores a "g" read as a separate 9 next to a value', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Énergie', '198 kcal'),
            ...row(220, 'Matières grasses', '15 g'),
            ...row(280, 'Glucides', '2,4'),
            cell('9', 520, 280, 20),
            ...row(340, 'Protéines', '11'),
            cell('9', 520, 340, 20),
        ]);

        expect(parsed.values).toMatchObject({
            fat: 15,
            carbs: 2.4,
            protein: 11,
        });
    });

    it('puts the salt on the last row when its label was matched one row too high', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 ml'),
            ...row(160, 'Énergie', '63 kcal'),
            ...row(220, 'Matières grasses', '< 0,5 g'),
            cell('Protéines', 20, 280, 200),
            cell('Sel / Zout', 20, 300, 200),
            cell('9,1 g', 400, 280, 110),
            cell('17,2 g', 400, 345, 110),
        ]);

        expect(parsed.values.salt).toBe(17.2);
        expect(parsed.values.protein).not.toBe(17.2);
    });

    it('takes the first value row under the energy for the fat when its label is unreadable', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Énergie', '365 kcal'),
            ...row(220, 'xx', '33 g'),
            ...row(280, 'yy', '24 g'),
            ...row(340, 'Protéines', '17 g'),
            ...row(400, 'Sel', '1,2 g'),
        ]);

        expect(parsed.values).toMatchObject({
            fat: 33,
            saturated_fat: 24,
            protein: 17,
            salt: 1.2,
        });
    });

    it('does not let a row with an unreadable label borrow the label above', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Énergie', '100 kcal'),
            ...row(220, 'Protéines', '9,1 g'),
            ...row(280, 'Gucices', '2,1 g'),
            ...row(340, 'Sel', '1,2 g'),
        ]);

        expect(parsed.values.protein).toBe(9.1);
        expect(parsed.values.salt).toBe(1.2);
    });
});

describe('numeric repair of misread values', () => {
    const KCAL = [...header('pour 100 g'), ...row(160, 'Énergie', '73 kcal')];

    it('repairs a lost decimal comma with the calories as a witness', () => {
        const parsed = parseLabelItems([
            ...KCAL,
            ...row(220, 'Matières grasses', '359'),
            ...row(280, 'Glucides', '939'),
            ...row(340, 'Protéines', '11 g'),
        ]);

        expect(parsed.values).toMatchObject({
            fat: 3.5,
            carbs: 9.3,
            protein: 1.1,
        });
        expect(parsed.repaired).toEqual(
            expect.arrayContaining(['fat', 'carbs', 'protein']),
        );
    });

    it('reads a leading zero as a decimal', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Matières grasses', '3 g'),
            ...row(220, 'Dont acides gras saturés', '04 g'),
            ...row(280, 'Sel', '091 g'),
        ]);

        expect(parsed.values).toMatchObject({ saturated_fat: 0.4, salt: 0.91 });
    });

    it('prefers one decimal over two for nutrients other than salt', () => {
        const parsed = parseLabelItems([
            ...KCAL,
            ...row(220, 'Matières grasses', '3,5 g'),
            ...row(280, 'Dont acides gras saturés', '049'),
        ]);

        expect(parsed.values.saturated_fat).toBe(0.4);
    });

    it('does not guess a lost comma without calories to check against', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Glucides', '280 g'),
            ...row(220, 'Protéines', '1,0 g'),
            ...row(280, 'Sel', '11 g'),
        ]);

        expect(parsed.values.carbs).toBeUndefined();
        expect(parsed.values.salt).toBe(11);
    });

    it('recovers a unit misread as a trailing 9 when the number is impossible', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Glucides', '289'),
            ...row(220, 'Sel', '1,1 g'),
        ]);

        expect(parsed.values.carbs).toBe(28);
    });

    it('deduces the one macro whose value is unreadable from the calories', () => {
        const parsed = parseLabelItems([
            ...KCAL,
            ...row(220, 'Matières grasses', '3,5 g'),
            ...row(280, 'Glucides', '9,3 g'),
            cell('Protéines', 20, 340, 300),
        ]);

        expect(parsed.values.protein).toBe(1.1);
        expect(parsed.deduced).toEqual(['protein']);
    });

    it('never deduces a nutrient printed as "< x"', () => {
        const parsed = parseLabelItems([
            ...header('pour 100 g'),
            ...row(160, 'Énergie', '63 kcal'),
            ...row(220, 'Matières grasses', '< 0,5 g'),
            ...row(280, 'Glucides', '0 g'),
            ...row(340, 'Protéines', '9,1 g'),
        ]);

        expect(parsed.values.fat).toBeUndefined();
    });
});
