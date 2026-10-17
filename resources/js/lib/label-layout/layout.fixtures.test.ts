import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';
import { loadFixtures } from '@/lib/ocr/fixtures';
import { scoreLabel, summarize } from '@/lib/ocr/scoring';
import { parseLabelItems } from './index';

const fixtures = loadFixtures();

describe('layout analysis on recorded OCR of real labels', () => {
    it('reports the score', () => {
        const report: string[] = [];
        const scores = fixtures.map((fixture) => {
            const parsed = parseLabelItems(fixture.items);
            const score = scoreLabel(parsed, fixture.truth);
            const bits = [
                ...score.wrong.map(
                    (key) =>
                        `${key}:${parsed.values[key]}≠${fixture.truth[key]}`,
                ),
                ...score.extra.map(
                    (key) => `${key}:EXTRA ${parsed.values[key]}`,
                ),
                ...score.missing.map(
                    (key) => `${key}:- (${fixture.truth[key]})`,
                ),
            ];
            const debug =
                (
                    parsed as unknown as {
                        rows?: string[];
                        debug?: {
                            basis: { kind: string; size: number | null };
                            headerText: string;
                            x0: number;
                            x1: number;
                            sample: string;
                        }[];
                    }
                ).debug ?? [];
            const cols = debug
                .map(
                    (c) =>
                        `[${c.x0}-${c.x1} ${c.basis.kind}${c.basis.size ?? ''} "${c.headerText}": ${c.sample}]`,
                )
                .join(' ');
            const rows =
                (parsed as unknown as { rows?: string[] }).rows?.join(' ') ??
                '';
            report.push(
                `${fixture.id} ${bits.length ? bits.join('  ') : 'tout juste'} COLS ${cols}  ROWS ${rows}${parsed.warnings.length ? '  ⚠ ' + parsed.warnings.join(' | ') : ''}`,
            );

            return score;
        });
        const total = summarize(scores);
        report.push(
            `TOTAL justes=${total.right}/${total.total} (${total.rightPct} %) fausses=${total.wrong} (${total.wrongPct} %) manquantes=${total.missing}`,
        );
        if (process.env.LAYOUT_REPORT)
            writeFileSync(process.env.LAYOUT_REPORT, report.join('\n'));
        expect(total.total).toBeGreaterThan(0);

        // Ratchet: raise these as the analysis improves, never lower them.
        expect(total.rightPct).toBeGreaterThanOrEqual(75);
        expect(total.wrongPct).toBeLessThanOrEqual(2);
    });

    it.each(['01', '02', '03', '05', '07', '09', '10', '12'])(
        'reads photo %s completely',
        (id) => {
            const fixture = fixtures.find((candidate) => candidate.id === id)!;
            const score = scoreLabel(
                parseLabelItems(fixture.items),
                fixture.truth,
            );

            expect(score.wrong).toEqual([]);
            expect(score.extra).toEqual([]);
            expect(score.missing).toEqual([]);
        },
    );

    it('never fills a value that a poor photo does not give', () => {
        for (const id of ['04', '06', '08', '11']) {
            const fixture = fixtures.find((candidate) => candidate.id === id)!;
            const score = scoreLabel(
                parseLabelItems(fixture.items),
                fixture.truth,
            );

            expect(score.wrong, id).toEqual([]);
            expect(score.extra, id).toEqual([]);
        }
    });
});
