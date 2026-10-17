import type { Box, Size } from './engine/types';

/** A rectangle in the displayed image's pixels. */
export type Rect = { x: number; y: number; w: number; h: number };

export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value));

/** Moves the rectangle without letting it leave the image. */
export function moveRect(
    rect: Rect,
    dx: number,
    dy: number,
    bounds: Size,
): Rect {
    return {
        ...rect,
        x: clamp(rect.x + dx, 0, bounds.width - rect.w),
        y: clamp(rect.y + dy, 0, bounds.height - rect.h),
    };
}

/** Drags one handle: the opposite side stays put, the size stays between `min` and the image. */
export function resizeRect(
    rect: Rect,
    handle: Handle,
    dx: number,
    dy: number,
    bounds: Size,
    min: number,
): Rect {
    let left = rect.x;
    let top = rect.y;
    let right = rect.x + rect.w;
    let bottom = rect.y + rect.h;

    if (handle.includes('w')) left = clamp(left + dx, 0, right - min);
    if (handle.includes('e'))
        right = clamp(right + dx, left + min, bounds.width);
    if (handle.includes('n')) top = clamp(top + dy, 0, bottom - min);
    if (handle.includes('s'))
        bottom = clamp(bottom + dy, top + min, bounds.height);

    return { x: left, y: top, w: right - left, h: bottom - top };
}

export function toPhotoRegion(rect: Rect, displayed: Size, natural: Size): Box {
    const sx = natural.width / displayed.width;
    const sy = natural.height / displayed.height;

    return {
        x0: rect.x * sx,
        y0: rect.y * sy,
        x1: (rect.x + rect.w) * sx,
        y1: (rect.y + rect.h) * sy,
    };
}

export function fromPhotoRegion(
    box: Box,
    displayed: Size,
    natural: Size,
): Rect {
    const sx = displayed.width / natural.width;
    const sy = displayed.height / natural.height;

    return {
        x: box.x0 * sx,
        y: box.y0 * sy,
        w: (box.x1 - box.x0) * sx,
        h: (box.y1 - box.y0) * sy,
    };
}
