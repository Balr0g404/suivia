import { describe, expect, it } from 'vite-plus/test';
import { formatInterval, splitInterval, treatmentSummary } from './treatments';

const base = {
    weekdays: null,
    interval_days: null,
    times: [{ time: '21:00', dose: null, slot_id: null }],
};

describe('treatmentSummary', () => {
    it('says every day', () => {
        expect(treatmentSummary({ ...base, schedule: 'daily' })).toBe(
            'Tous les jours à 21:00',
        );
    });

    it('lists the weekdays and several times', () => {
        expect(
            treatmentSummary({
                ...base,
                schedule: 'weekdays',
                weekdays: [1, 3, 5],
                times: [
                    { time: '08:00', dose: null, slot_id: null },
                    { time: '20:00', dose: null, slot_id: null },
                ],
            }),
        ).toBe('Lun., mer., ven. à 08:00 et 20:00');
    });

    it('reads weekdays that arrive as text', () => {
        expect(
            treatmentSummary({
                ...base,
                schedule: 'weekdays',
                weekdays: ['1', '3'] as unknown as number[],
            }),
        ).toBe('Lun., mer. à 21:00');
    });

    it('says every N days', () => {
        expect(
            treatmentSummary({
                ...base,
                schedule: 'interval',
                interval_days: 3,
                times: [{ time: '09:00', dose: null, slot_id: null }],
            }),
        ).toBe('Tous les 3 jours à 09:00');
    });

    it('says as needed', () => {
        expect(
            treatmentSummary({ ...base, schedule: 'as_needed', times: [] }),
        ).toBe('Prise ponctuelle');
    });
});

describe('formatInterval', () => {
    it.each([
        [360, '6 h'],
        [90, '1 h 30'],
        [45, '45 min'],
        [10080, '7 jours'],
        [1440, '24 h'],
    ])('writes %i minutes as %s', (minutes, label) => {
        expect(formatInterval(minutes)).toBe(label);
    });
});

describe('splitInterval', () => {
    it('splits minutes into hours and minutes for the form', () => {
        expect(splitInterval(150)).toEqual({ hours: 2, minutes: 30 });
        expect(splitInterval(null)).toEqual({ hours: 0, minutes: 0 });
    });
});
