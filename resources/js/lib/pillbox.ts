import type { Dose, Slot } from '@/types/treatments';

export type Compartment = {
    key: string;
    slot: Slot | null;
    name: string;
    doses: Dose[];
    taken: number;
    expected: number;
    late: number;
};

export const OTHER_KEY = 'other';

const byTime = (a: Dose, b: Dose) =>
    a.time.localeCompare(b.time) || a.id - b.id;

const compartment = (
    key: string,
    slot: Slot | null,
    name: string,
    doses: Dose[],
): Compartment => ({
    key,
    slot,
    name,
    doses,
    taken: doses.filter((dose) => dose.status === 'taken').length,
    expected: doses.filter((dose) => dose.status !== 'skipped').length,
    late: doses.filter((dose) => dose.status === 'pending' && dose.overdue)
        .length,
});

/** One compartment per slot (in the order given), plus "Autres" for the doses of no known slot. */
export function groupBySlot(doses: Dose[], slots: Slot[]): Compartment[] {
    const known = new Set(slots.map((slot) => slot.id));
    const groups = slots.map((slot) =>
        compartment(
            String(slot.id),
            slot,
            slot.name,
            doses.filter((dose) => dose.slot_id === slot.id),
        ),
    );
    const others = doses.filter(
        (dose) => dose.slot_id === null || !known.has(dose.slot_id),
    );

    return others.length > 0
        ? [...groups, compartment(OTHER_KEY, null, 'Autres', others)]
        : groups;
}

/** What is due now or late, earliest first, whatever the slot. */
export function dueNow(doses: Dose[]): Dose[] {
    return doses
        .filter((dose) => dose.status === 'pending' && dose.overdue)
        .sort(byTime);
}

export function nextPending(doses: Dose[]): Dose | null {
    return (
        doses
            .filter((dose) => dose.status === 'pending' && !dose.overdue)
            .sort(byTime)[0] ?? null
    );
}

/** The compartment to open first: the first with a late dose, else the first not finished. */
export function defaultCompartment(compartments: Compartment[]): string | null {
    return (
        compartments.find((group) => group.late > 0)?.key ??
        compartments.find((group) => group.expected > group.taken)?.key ??
        null
    );
}

const pad = (value: number) => String(value).padStart(2, '0');

/** "+38 min", "+1 h 05", "+8 h". */
export function lateLabel(minutes: number): string {
    if (minutes < 60) {
        return `+${minutes} min`;
    }

    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;

    return rest === 0 ? `+${hours} h` : `+${hours} h ${pad(rest)}`;
}

/** "5 h 12", "12 min", "45 s", then "Disponible". */
export function formatCountdown(ms: number): string {
    if (ms <= 0) {
        return 'Disponible';
    }

    if (ms < 60_000) {
        return `${Math.ceil(ms / 1000)} s`;
    }

    const minutes = Math.ceil(ms / 60_000);

    if (minutes < 60) {
        return `${minutes} min`;
    }

    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;

    return rest === 0 ? `${hours} h` : `${hours} h ${pad(rest)}`;
}

export function availability(
    availableAt: string | null,
    now: number,
): { available: boolean; remainingMs: number } {
    if (availableAt === null) {
        return { available: true, remainingMs: 0 };
    }

    const remainingMs = Date.parse(availableAt) - now;

    return remainingMs <= 0
        ? { available: true, remainingMs: 0 }
        : { available: false, remainingMs };
}
