import { usePage } from '@inertiajs/react';

export type ModuleKey =
    | 'journal'
    | 'emotions'
    | 'transit'
    | 'treatments'
    | 'weight'
    | 'bilan';

/** Modules the current user has switched on (shared by the server on every page). */
export function useModules() {
    const { modules } = usePage<{ modules?: ModuleKey[] }>().props;
    const enabled = modules ?? [];

    return {
        modules: enabled,
        has: (module: ModuleKey) => enabled.includes(module),
    };
}
