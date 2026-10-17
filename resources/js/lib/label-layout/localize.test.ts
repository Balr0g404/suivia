import { describe, expect, it } from 'vite-plus/test';
import { loadFixtures } from '@/lib/ocr/fixtures';
import type { OcrItem } from '@/lib/ocr/engine/types';
import { localizeTable } from './localize';

const SIZE = { width: 2268, height: 4032 };
const fixtures = loadFixtures();
const inside = (box: OcrItem['box'], region: OcrItem['box']) =>
    box.x0 >= region.x0 - 1 &&
    box.x1 <= region.x1 + 1 &&
    box.y0 >= region.y0 - 1 &&
    box.y1 <= region.y1 + 1;
const numbersOf = (truth: Record<string, number>) =>
    Object.values(truth)
        .filter((value) => value > 0)
        .flatMap((value) => [String(value).replace('.', ','), String(value)])
        .filter((text) => text.length >= 3);

describe('localizeTable', () => {
    it.each(['01', '02', '07', '12'])(
        'photo %s: the region holds the printed values and leaves the rest out',
        (id) => {
            const fixture = fixtures.find((candidate) => candidate.id === id)!;
            const found = localizeTable(fixture.items, SIZE);

            expect(found).not.toBeNull();
            const { region } = found!;
            const values = numbersOf(fixture.truth as Record<string, number>);
            const valueItems = fixture.items.filter(
                (item) =>
                    values.some((text) => item.text.includes(text)) &&
                    /\d/.test(item.text),
            );

            expect(valueItems.length).toBeGreaterThanOrEqual(2);
            for (const item of valueItems)
                expect(inside(item.box, region), item.text).toBe(true);
            expect(region.y1 - region.y0).toBeLessThan(SIZE.height * 0.6);
        },
    );

    it('leaves out the ingredient list above the table of photo 02', () => {
        const fixture = fixtures.find((candidate) => candidate.id === '02')!;
        const { region } = localizeTable(fixture.items, SIZE)!;
        const ingredients = fixture.items.find((item) =>
            item.text.includes('Ingrédients'),
        )!;

        expect(inside(ingredients.box, region)).toBe(false);
    });

    it('finds running text without a table (photo 11)', () => {
        const fixture = fixtures.find((candidate) => candidate.id === '11')!;
        const found = localizeTable(fixture.items, SIZE);

        expect(found).not.toBeNull();
        const title = fixture.items.find((item) =>
            item.text.includes('Mimolete'),
        )!;
        const lot = fixture.items.find((item) => item.text.includes('LOT'))!;

        expect(inside(title.box, found!.region)).toBe(false);
        expect(inside(lot.box, found!.region)).toBe(false);
    });

    it('finds nothing in ordinary text', () => {
        const items: OcrItem[] = [
            'Boulangerie du coin',
            'Ouvert du lundi au samedi',
            'Pain, viennoiseries',
        ].map((text, index) => ({
            text,
            box: {
                x0: 40,
                y0: 100 + index * 90,
                x1: 700,
                y1: 150 + index * 90,
            },
            confidence: 0.9,
        }));

        expect(localizeTable(items, SIZE)).toBeNull();
    });

    it('stays inside the photo', () => {
        const fixture = fixtures.find((candidate) => candidate.id === '12')!;
        const { region } = localizeTable(fixture.items, {
            width: 2268,
            height: 4032,
        })!;

        expect(region.x0).toBeGreaterThanOrEqual(0);
        expect(region.y0).toBeGreaterThanOrEqual(0);
        expect(region.x1).toBeLessThanOrEqual(2268);
        expect(region.y1).toBeLessThanOrEqual(4032);
    });
});
