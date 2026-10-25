import type { Schedule, Treatment } from '@/types/treatments';

export const SCHEDULE_OPTIONS: [Schedule, string][] = [
    ['daily', 'Tous les jours'],
    ['weekdays', 'Certains jours'],
    ['interval', 'Tous les N jours'],
    ['as_needed', 'Prise ponctuelle'],
];

/** ISO weekdays (1 = Monday), in the order shown to the person. */
export const WEEKDAYS: [number, string][] = [
    [1, 'Lun.'],
    [2, 'mar.'],
    [3, 'mer.'],
    [4, 'jeu.'],
    [5, 'ven.'],
    [6, 'sam.'],
    [7, 'dim.'],
];

const WEEKDAY_NAMES = new Map(WEEKDAYS);

type Summarised = Pick<
    Treatment,
    'schedule' | 'weekdays' | 'interval_days' | 'times'
>;

function joinTimes(times: { time: string }[]): string {
    const labels = times.map((slot) => slot.time);

    return labels.length > 1
        ? `${labels.slice(0, -1).join(', ')} et ${labels[labels.length - 1]}`
        : labels.join('');
}

/** "Tous les jours à 21:00", "Lun., mer., ven. à 08:00 et 20:00"… */
export function treatmentSummary(treatment: Summarised): string {
    if (treatment.schedule === 'as_needed') {
        return 'Prise ponctuelle';
    }

    const at = ` à ${joinTimes(treatment.times)}`;

    if (treatment.schedule === 'weekdays') {
        const days = (treatment.weekdays ?? [])
            .map(Number)
            .sort((a, b) => a - b)
            .map((day, index) => {
                const name = WEEKDAY_NAMES.get(day) ?? '';

                return index === 0
                    ? name.charAt(0).toUpperCase() + name.slice(1)
                    : name.toLowerCase();
            });

        return `${days.join(', ')}${at}`;
    }

    if (treatment.schedule === 'interval') {
        return `Tous les ${treatment.interval_days} jours${at}`;
    }

    return `Tous les jours${at}`;
}
