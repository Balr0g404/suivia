export type Meal = 'petit-dejeuner' | 'dejeuner' | 'gouter' | 'diner' | 'autre';

export const MEALS: { value: Meal; label: string }[] = [
    { value: 'petit-dejeuner', label: 'Petit-déjeuner' },
    { value: 'dejeuner', label: 'Déjeuner' },
    { value: 'gouter', label: 'Goûter' },
    { value: 'diner', label: 'Dîner' },
    { value: 'autre', label: 'Autre' },
];

/** Meal usually eaten at "HH:MM" ("autre" is never suggested). Same thresholds as App\Enums\Meal::suggestedAt. */
export function suggestMeal(time: string): Meal {
    const hour = Number(time.slice(0, 2));

    if (hour < 11) return 'petit-dejeuner';
    if (hour < 15) return 'dejeuner';
    if (hour < 18) return 'gouter';

    return 'diner';
}

function parisParts(now: Date): Record<string, string> {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Paris',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(now);

    return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

/** "HH:mm" on the Europe/Paris clock. */
export function parisTime(now: Date = new Date()): string {
    const { hour, minute } = parisParts(now);

    return `${hour}:${minute}`;
}

/** "YYYY-MM-DD" on the Europe/Paris calendar. */
export function parisDate(now: Date = new Date()): string {
    const { year, month, day } = parisParts(now);

    return `${year}-${month}-${day}`;
}
