import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

/** True while an Inertia visit is in flight (between `start` and `finish`). */
export function useNavigating(): boolean {
    const [navigating, setNavigating] = useState(false);

    useEffect(() => {
        const offStart = router.on('start', () => setNavigating(true));
        const offFinish = router.on('finish', () => setNavigating(false));

        return () => {
            offStart();
            offFinish();
        };
    }, []);

    return navigating;
}
