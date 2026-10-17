import { describe, expect, it } from 'vite-plus/test';
import { acceptCode, isValidGtin } from './barcode';

describe('isValidGtin', () => {
    it.each(['3017620422003', '96385074', '036000291452'])(
        'accepts %s',
        (code) => {
            expect(isValidGtin(code)).toBe(true);
        },
    );

    it.each([
        '3017620422004',
        '96385075',
        '1234',
        '30176204220A3',
        '3017 6204 2200 3',
        '',
    ])('rejects %s', (code) => {
        expect(isValidGtin(code)).toBe(false);
    });
});

describe('acceptCode', () => {
    it('trims a valid code and rejects the rest', () => {
        expect(acceptCode(' 3017620422003\n')).toBe('3017620422003');
        expect(acceptCode('3017620422004')).toBeNull();
        expect(acceptCode('')).toBeNull();
        expect(acceptCode('hello')).toBeNull();
    });
});
