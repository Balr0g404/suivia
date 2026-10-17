import type { InterventionKind, NightWindow } from '@/types/transit';

export const URGENCY_LABELS = [
    'Aucune',
    'Légère',
    'Modérée',
    'Forte',
    'Avec fuite',
] as const;

export const BRISTOL_LABELS: Record<number, string> = {
    1: 'Petites boules dures, séparées',
    2: 'Saucisse grumeleuse',
    3: 'Saucisse avec craquelures',
    4: 'Saucisse lisse et molle',
    5: 'Morceaux mous aux bords nets',
    6: 'Morceaux duveteux, consistance pâteuse',
    7: 'Liquide, sans morceaux solides',
};

const toMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);

    return hours * 60 + minutes;
};

/** Same rule as the server: start inclusive, end exclusive, may cross midnight. */
export function isInNight(time: string, window: NightWindow): boolean {
    const t = toMinutes(time);
    const start = toMinutes(window.starts_at);
    const end = toMinutes(window.ends_at);

    if (start === end) {
        return false;
    }

    return start < end ? t >= start && t < end : t >= start || t < end;
}

/** Adds elapsed milliseconds to a naive "YYYY-MM-DDTHH:MM" wall-clock string. */
export function advanceLocal(local: string, elapsedMs: number): string {
    const base = Date.parse(`${local}:00Z`);

    return new Date(base + elapsedMs).toISOString().slice(0, 16);
}

export const KIND_LABELS: Record<InterventionKind, string> = {
    probiotic: 'Probiotique',
    medication: 'Traitement médical',
    neurostimulation: 'Neurostimulation',
    other: 'Autre',
};

export const KIND_OPTIONS = Object.entries(KIND_LABELS) as [
    InterventionKind,
    string,
][];
