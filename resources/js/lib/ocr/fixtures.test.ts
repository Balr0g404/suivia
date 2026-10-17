import { readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';
import { loadFixtures } from './fixtures';

describe('recorded OCR fixtures', () => {
    const fixtures = loadFixtures();

    it('has the twelve reference photos', () => {
        expect(fixtures.map((fixture) => fixture.id)).toEqual([
            '01',
            '02',
            '03',
            '04',
            '05',
            '06',
            '07',
            '08',
            '09',
            '10',
            '11',
            '12',
        ]);
    });

    it.each(fixtures.map((fixture) => [fixture.id, fixture] as const))(
        '%s has real, well-formed items',
        (_id, fixture) => {
            expect(fixture.items.length).toBeGreaterThanOrEqual(15);
            expect(fixture.truth.kcal).toBeGreaterThan(0);
            expect(fixture.description.length).toBeGreaterThan(5);

            for (const { text, box, confidence } of fixture.items) {
                expect(text.trim()).not.toBe('');
                expect(box.x0).toBeLessThan(box.x1);
                expect(box.y0).toBeLessThan(box.y1);
                expect(box.x0).toBeGreaterThanOrEqual(0);
                expect(box.x1).toBeLessThanOrEqual(2268);
                expect(box.y1).toBeLessThanOrEqual(4032);
                expect(confidence).toBeGreaterThan(0);
                expect(confidence).toBeLessThanOrEqual(1);
            }
        },
    );

    it('stays small enough to live in Git', () => {
        const dir = 'resources/js/lib/fixtures/ocr';
        const bytes = readdirSync(dir).reduce(
            (sum, name) => sum + statSync(`${dir}/${name}`).size,
            0,
        );

        expect(bytes).toBeLessThan(600 * 1024);
    });
});
