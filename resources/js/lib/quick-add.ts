import { useEffect, useRef } from 'react';

/** Forms that can be opened straight from a shortcut on another page. */
export type QuickAddKind = 'meal' | 'void' | 'stool';

type Listener = () => void;

let pending: QuickAddKind | null = null;
const listeners = new Set<Listener>();

/**
 * Remembers which form a shortcut wants open. The target page picks it up when
 * it mounts, or immediately when the user is already on that page.
 */
export function requestQuickAdd(kind: QuickAddKind): void {
    pending = kind;
    listeners.forEach((listener) => listener());
}

/** Calls `open` whenever a shortcut asks for one of `kinds` on this page. */
export function useQuickAdd(
    kinds: QuickAddKind[],
    open: (kind: QuickAddKind) => void,
): void {
    const latest = useRef({ kinds, open });

    latest.current = { kinds, open };

    useEffect(() => {
        const consume = () => {
            const { kinds: accepted, open: handler } = latest.current;

            if (pending !== null && accepted.includes(pending)) {
                const kind = pending;

                pending = null;
                handler(kind);
            }
        };

        consume();
        listeners.add(consume);

        return () => {
            listeners.delete(consume);
        };
    }, []);
}
