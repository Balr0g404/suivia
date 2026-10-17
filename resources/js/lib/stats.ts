export type DayStatus = 'none' | 'under' | 'near' | 'over';

/** Same thresholds as the server-side BudgetGauge (integer-friendly at the 90 % boundary). */
export function dayStatus(kcal: number, budget: number | null): DayStatus {
    if (budget === null) {
        return 'none';
    }

    if (kcal * 10 <= budget * 9) {
        return 'under';
    }

    return kcal <= budget ? 'near' : 'over';
}

export const STATUS_COLOR: Record<DayStatus, string> = {
    none: 'var(--chart-1)',
    under: 'var(--budget-under)',
    near: 'var(--budget-near)',
    over: 'var(--budget-over)',
};

/** "2026-03-04" -> "04/03" */
export function shortDate(iso: string): string {
    const [, month, day] = iso.split('-');

    return `${day}/${month}`;
}

export function longDay(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
        weekday: 'short',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(`${iso}T00:00:00Z`));
}

/** "2026-03" -> "mars 2026" */
export function monthLabel(month: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(`${month}-01T00:00:00Z`));
}
