import { describe, expect, it } from 'vite-plus/test';
import { fromPhotoRegion, moveRect, resizeRect, toPhotoRegion } from './crop';

const BOUNDS = { width: 400, height: 300 };

describe('moveRect', () => {
    it('moves the rectangle', () => {
        expect(
            moveRect({ x: 50, y: 50, w: 100, h: 80 }, 20, -10, BOUNDS),
        ).toEqual({ x: 70, y: 40, w: 100, h: 80 });
    });

    it('keeps it inside the image', () => {
        expect(
            moveRect({ x: 50, y: 50, w: 100, h: 80 }, -500, 500, BOUNDS),
        ).toEqual({ x: 0, y: 220, w: 100, h: 80 });
        expect(
            moveRect({ x: 50, y: 50, w: 100, h: 80 }, 500, -500, BOUNDS),
        ).toEqual({ x: 300, y: 0, w: 100, h: 80 });
    });
});

describe('resizeRect', () => {
    const rect = { x: 100, y: 100, w: 100, h: 100 };

    it('drags a corner while the opposite one stays put', () => {
        expect(resizeRect(rect, 'se', 30, 20, BOUNDS, 40)).toEqual({
            x: 100,
            y: 100,
            w: 130,
            h: 120,
        });
        expect(resizeRect(rect, 'nw', -30, -20, BOUNDS, 40)).toEqual({
            x: 70,
            y: 80,
            w: 130,
            h: 120,
        });
    });

    it('drags an edge', () => {
        expect(resizeRect(rect, 'e', 25, 99, BOUNDS, 40)).toEqual({
            x: 100,
            y: 100,
            w: 125,
            h: 100,
        });
        expect(resizeRect(rect, 'n', 99, -30, BOUNDS, 40)).toEqual({
            x: 100,
            y: 70,
            w: 100,
            h: 130,
        });
    });

    it('never gets smaller than the minimum', () => {
        expect(resizeRect(rect, 'se', -90, -90, BOUNDS, 40)).toEqual({
            x: 100,
            y: 100,
            w: 40,
            h: 40,
        });
        expect(resizeRect(rect, 'nw', 90, 90, BOUNDS, 40)).toEqual({
            x: 160,
            y: 160,
            w: 40,
            h: 40,
        });
    });

    it('never leaves the image', () => {
        expect(resizeRect(rect, 'se', 900, 900, BOUNDS, 40)).toEqual({
            x: 100,
            y: 100,
            w: 300,
            h: 200,
        });
        expect(resizeRect(rect, 'nw', -900, -900, BOUNDS, 40)).toEqual({
            x: 0,
            y: 0,
            w: 200,
            h: 200,
        });
    });
});

describe('photo coordinates', () => {
    const displayed = { width: 400, height: 300 };
    const natural = { width: 2000, height: 1500 };

    it('scales a rectangle to photo pixels and back', () => {
        const region = toPhotoRegion(
            { x: 40, y: 30, w: 200, h: 150 },
            displayed,
            natural,
        );

        expect(region).toEqual({ x0: 200, y0: 150, x1: 1200, y1: 900 });
        expect(fromPhotoRegion(region, displayed, natural)).toEqual({
            x: 40,
            y: 30,
            w: 200,
            h: 150,
        });
    });
});
