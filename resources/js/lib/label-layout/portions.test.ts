import { describe, expect, it } from 'vite-plus/test';
import { toPer100 } from './portions';

describe('toPer100', () => {
    it('scales a per-portion value to 100 g', () => {
        expect(toPer100(3.6, 20)).toBe(18);
        expect(toPer100(110, 30)).toBe(366.67);
        expect(toPer100(0.36, 30)).toBe(1.2);
    });

    it('keeps zero', () => {
        expect(toPer100(0, 45)).toBe(0);
    });
});
