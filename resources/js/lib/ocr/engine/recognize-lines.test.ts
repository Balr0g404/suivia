import { describe, expect, it } from 'vite-plus/test';
import { decodeCtc, recognitionWidth } from './recognize-lines';

/** One row of class probabilities per time step. */
function steps(rows: number[][]): Float32Array {
    return Float32Array.from(rows.flat());
}

// class 0 = blank, 1 = a, 2 = b, 3 = space
const DICTIONARY = ['blank', 'a', 'b', ' '];
const hot = (index: number, p = 0.9) =>
    [0, 1, 2, 3].map((i) => (i === index ? p : (1 - p) / 3));

describe('decodeCtc', () => {
    it('merges repeats, drops blanks and keeps a repeat that a blank separates', () => {
        const rows = [hot(1), hot(1), hot(0), hot(1), hot(2)];

        expect(decodeCtc(steps(rows), rows.length, 4, DICTIONARY).text).toBe(
            'aab',
        );
    });

    it('averages the confidence of the kept steps only', () => {
        const rows = [hot(1, 0.8), hot(0, 0.99), hot(2, 0.6)];
        const { confidence } = decodeCtc(
            steps(rows),
            rows.length,
            4,
            DICTIONARY,
        );

        expect(confidence).toBeCloseTo(0.7, 5);
    });

    it('returns an empty text with zero confidence when everything is blank', () => {
        const rows = [hot(0), hot(0)];

        expect(decodeCtc(steps(rows), rows.length, 4, DICTIONARY)).toEqual({
            text: '',
            confidence: 0,
        });
    });

    it('reads spaces', () => {
        const rows = [hot(1), hot(3), hot(2)];

        expect(decodeCtc(steps(rows), rows.length, 4, DICTIONARY).text).toBe(
            'a b',
        );
    });
});

describe('recognitionWidth', () => {
    it('scales the width with the box aspect ratio at height 48', () => {
        expect(recognitionWidth(200, 24)).toBe(400);
    });

    it('is bounded', () => {
        expect(recognitionWidth(1, 100)).toBe(16);
        expect(recognitionWidth(100000, 10)).toBe(2400);
    });
});
