import { useCallback, useEffect, useState } from 'react';

const KEY = 'mydiet:show-bristol';

/** The Bristol scale stays out of the summaries until the user asks for it; the choice is remembered per device. */
export function useShowBristol(): [boolean, (show: boolean) => void] {
    const [show, setShow] = useState(false);

    useEffect(() => {
        try {
            setShow(window.localStorage.getItem(KEY) === '1');
        } catch {
            // Storage unavailable: stay hidden.
        }
    }, []);

    const update = useCallback((next: boolean) => {
        setShow(next);

        try {
            window.localStorage.setItem(KEY, next ? '1' : '0');
        } catch {
            // Not remembered, still applied for this visit.
        }
    }, []);

    return [show, update];
}
