import { useEffect, useRef } from 'react';

/** Forms that can be opened straight from a shortcut on another page. */
export type QuickAddKind = 'meal' | 'void' | 'stool';

type Listener = () => void;

/** How long a requested form waits for its page to mount. */
const PENDING_TTL_MS = 3000;

let pending: QuickAddKind | null = null;
const listeners = new Set<Listener>();

/**
 * Remembers which form a shortcut wants open. The target page picks it up when
 * it mounts, or immediately when the user is already on that page.
 */
export function requestQuickAdd(kind: QuickAddKind): void {
    pending = kind;
    // A visit that is redirected or fails must not open a form on a later page.
    window.setTimeout(() => {
        if (pending === kind) {
            pending = null;
        }
    }, PENDING_TTL_MS);
    listeners.forEach((listener) => listener());
}

/** Calls `open` whenever a shortcut asks for one of `kinds` on this page. */
export function useQuickAdd<K extends QuickAddKind>(
    kinds: K[],
    open: (kind: K) => void,
): void {
    const latest = useRef({ kinds, open });

    latest.current = { kinds, open };

    useEffect(() => {
        const consume = () => {
            const { kinds: accepted, open: handler } = latest.current;

            if (pending !== null && accepted.includes(pending as K)) {
                const kind = pending as K;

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
