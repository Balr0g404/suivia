import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    fromPhotoRegion,
    moveRect,
    resizeRect,
    toPhotoRegion,
    type Handle,
    type Rect,
} from '@/lib/ocr/crop';
import type { Box, Size } from '@/lib/ocr/engine/types';

type Props = {
    image: Blob;
    /** Size of the photo in pixels, as read by the engine. */
    size: Size;
    initial: Box | null;
    busy?: boolean;
    onConfirm: (region: Box) => void;
    onCancel: () => void;
};

const MIN = 64;
const HANDLES: { handle: Handle; className: string }[] = [
    { handle: 'nw', className: '-left-3 -top-3 cursor-nwse-resize' },
    { handle: 'ne', className: '-right-3 -top-3 cursor-nesw-resize' },
    { handle: 'sw', className: '-bottom-3 -left-3 cursor-nesw-resize' },
    { handle: 'se', className: '-bottom-3 -right-3 cursor-nwse-resize' },
];

/** The photo with an adjustable rectangle: the part of it to read again at full resolution. */
export function CropLabel({
    image,
    size,
    initial,
    busy = false,
    onConfirm,
    onCancel,
}: Props) {
    const url = useMemo(() => URL.createObjectURL(image), [image]);
    const picture = useRef<HTMLImageElement>(null);
    const [displayed, setDisplayed] = useState<Size | null>(null);
    const [rect, setRect] = useState<Rect | null>(null);
    const drag = useRef<{
        mode: 'move' | Handle;
        x: number;
        y: number;
        start: Rect;
    } | null>(null);

    useEffect(() => () => URL.revokeObjectURL(url), [url]);

    const measure = () => {
        const element = picture.current;

        if (!element) return;

        const shown = {
            width: element.clientWidth,
            height: element.clientHeight,
        };
        setDisplayed(shown);
        setRect(
            initial
                ? fromPhotoRegion(initial, shown, size)
                : {
                      x: shown.width * 0.04,
                      y: shown.height * 0.04,
                      w: shown.width * 0.92,
                      h: shown.height * 0.92,
                  },
        );
    };

    const begin = (mode: 'move' | Handle) => (event: React.PointerEvent) => {
        if (!rect) return;

        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
            mode,
            x: event.clientX,
            y: event.clientY,
            start: rect,
        };
    };

    const update = (event: React.PointerEvent) => {
        const current = drag.current;

        if (!current || !displayed) return;

        const dx = event.clientX - current.x;
        const dy = event.clientY - current.y;
        setRect(
            current.mode === 'move'
                ? moveRect(current.start, dx, dy, displayed)
                : resizeRect(
                      current.start,
                      current.mode,
                      dx,
                      dy,
                      displayed,
                      MIN,
                  ),
        );
    };

    const end = () => {
        drag.current = null;
    };

    const key = (event: React.KeyboardEvent) => {
        if (!rect || !displayed) return;

        const step = 8;
        const delta: Record<string, [number, number]> = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
        };
        const move = delta[event.key];

        if (!move) return;

        event.preventDefault();
        setRect(
            event.shiftKey
                ? resizeRect(rect, 'se', move[0], move[1], displayed, MIN)
                : moveRect(rect, move[0], move[1], displayed),
        );
    };

    return (
        <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">
                Ajustez le rectangle sur le tableau nutritionnel (déplacez-le,
                tirez les coins), puis relancez la lecture.
            </p>
            <div className="relative mx-auto w-fit max-w-full select-none">
                <img
                    ref={picture}
                    src={url}
                    alt="Photo de l’emballage"
                    onLoad={measure}
                    className="block max-h-[55dvh] max-w-full"
                    draggable={false}
                />
                {rect && (
                    <>
                        <div
                            className="pointer-events-none absolute inset-0 bg-black/45"
                            style={{
                                clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${rect.x}px ${rect.y}px, ${rect.x}px ${rect.y + rect.h}px, ${rect.x + rect.w}px ${rect.y + rect.h}px, ${rect.x + rect.w}px ${rect.y}px, ${rect.x}px ${rect.y}px)`,
                            }}
                        />
                        <div
                            role="group"
                            tabIndex={0}
                            aria-label="Zone du tableau : flèches pour déplacer, Maj + flèches pour redimensionner"
                            data-test="crop-rect"
                            className="absolute touch-none border-2 border-primary outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
                            style={{
                                left: rect.x,
                                top: rect.y,
                                width: rect.w,
                                height: rect.h,
                            }}
                            onPointerDown={begin('move')}
                            onPointerMove={update}
                            onPointerUp={end}
                            onPointerCancel={end}
                            onKeyDown={key}
                        >
                            {HANDLES.map(({ handle, className }) => (
                                <span
                                    key={handle}
                                    data-test={`crop-handle-${handle}`}
                                    className={`absolute size-6 touch-none rounded-full border-2 border-primary bg-background ${className}`}
                                    onPointerDown={begin(handle)}
                                    onPointerMove={update}
                                    onPointerUp={end}
                                    onPointerCancel={end}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>
            <div className="grid grid-cols-2 gap-2">
                <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={onCancel}
                >
                    Annuler
                </Button>
                <Button
                    type="button"
                    disabled={busy || !rect || !displayed}
                    data-test="crop-confirm"
                    onClick={() =>
                        rect &&
                        displayed &&
                        onConfirm(toPhotoRegion(rect, displayed, size))
                    }
                >
                    {busy ? 'Lecture…' : 'Relire cette zone'}
                </Button>
            </div>
        </div>
    );
}
