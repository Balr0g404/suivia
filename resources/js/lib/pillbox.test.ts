import { describe, expect, it } from 'vite-plus/test';
import {
    availability,
    defaultCompartment,
    dueNow,
    formatCountdown,
    groupBySlot,
    lateLabel,
    nextPending,
} from './pillbox';
import type { Dose, Slot } from '@/types/treatments';

const slots: Slot[] = [
    { id: 1, name: 'Matin', time: '08:00' },
    { id: 2, name: 'Midi', time: '12:00' },
    { id: 3, name: 'Soir', time: '20:00' },
];

let next = 1;

const dose = (patch: Partial<Dose>): Dose => ({
    id: next++,
    treatment_id: 1,
    name: 'Bilastine',
    dose: null,
    slot_id: 1,
    time: '08:00',
    status: 'pending',
    taken_at: null,
    taken_time: null,
    overdue: false,
    late_minutes: null,
    ...patch,
});

describe('groupBySlot', () => {
    it('follows the order of the slots and keeps the empty ones', () => {
        const groups = groupBySlot(
            [dose({ slot_id: 3, time: '20:00' }), dose({ slot_id: 1 })],
            slots,
        );

        expect(groups.map((group) => group.name)).toEqual([
            'Matin',
            'Midi',
            'Soir',
        ]);
        expect(groups.map((group) => group.doses.length)).toEqual([1, 0, 1]);
    });

    it('counts taken and expected doses, skipped ones are not expected', () => {
        const [morning] = groupBySlot(
            [
                dose({ status: 'taken' }),
                dose({ status: 'skipped' }),
                dose({ status: 'pending' }),
            ],
            slots,
        );

        expect(morning.taken).toBe(1);
        expect(morning.expected).toBe(2);
    });

    it('counts the late doses of a slot', () => {
        const [morning] = groupBySlot(
            [
                dose({ overdue: true, late_minutes: 12 }),
                dose({ overdue: false }),
            ],
            slots,
        );

        expect(morning.late).toBe(1);
    });

    it('files the doses without a known slot under "Autres", last, only when needed', () => {
        const groups = groupBySlot(
            [dose({ slot_id: null }), dose({ slot_id: 99 })],
            slots,
        );
        const other = groups[groups.length - 1];

        expect(other.key).toBe('other');
        expect(other.slot).toBeNull();
        expect(other.name).toBe('Autres');
        expect(other.doses).toHaveLength(2);
        expect(groupBySlot([dose({})], slots).map((g) => g.key)).not.toContain(
            'other',
        );
    });

    it('puts everything under "Autres" when the person has no slot', () => {
        const groups = groupBySlot([dose({}), dose({})], []);

        expect(groups.map((group) => group.key)).toEqual(['other']);
    });
});

describe('dueNow and nextPending', () => {
    const doses = [
        dose({ id: 10, time: '20:00', overdue: true, late_minutes: 38 }),
        dose({ id: 11, time: '12:00', overdue: true, late_minutes: 500 }),
        dose({ id: 12, time: '22:30', overdue: false }),
        dose({ id: 13, time: '08:00', status: 'taken' }),
        dose({ id: 14, time: '09:00', status: 'skipped' }),
        dose({ id: 15, time: '23:00', overdue: false }),
    ];

    it('lists the late pending doses, earliest first', () => {
        expect(dueNow(doses).map((d) => d.id)).toEqual([11, 10]);
    });

    it('finds the first pending dose that is not late yet', () => {
        expect(nextPending(doses)?.id).toBe(12);
        expect(nextPending([dose({ status: 'taken' })])).toBeNull();
    });
});

describe('defaultCompartment', () => {
    it('opens the first slot with a late dose', () => {
        const groups = groupBySlot(
            [
                dose({ slot_id: 1, status: 'taken' }),
                dose({ slot_id: 2, overdue: true, late_minutes: 5 }),
                dose({ slot_id: 3 }),
            ],
            slots,
        );

        expect(defaultCompartment(groups)).toBe('2');
    });

    it('otherwise opens the first slot that is not finished', () => {
        const groups = groupBySlot(
            [dose({ slot_id: 1, status: 'taken' }), dose({ slot_id: 2 })],
            slots,
        );

        expect(defaultCompartment(groups)).toBe('2');
    });

    it('opens nothing when everything is done or nothing is planned', () => {
        expect(
            defaultCompartment(
                groupBySlot([dose({ status: 'taken' })], slots),
            ),
        ).toBeNull();
        expect(defaultCompartment(groupBySlot([], slots))).toBeNull();
    });
});

describe('lateLabel', () => {
    it.each([
        [38, '+38 min'],
        [60, '+1 h'],
        [65, '+1 h 05'],
        [480, '+8 h'],
    ])('writes %i minutes as %s', (minutes, label) => {
        expect(lateLabel(minutes)).toBe(label);
    });
});

describe('formatCountdown', () => {
    it.each([
        [18_720_000, '5 h 12'],
        [3_600_000, '1 h'],
        [720_000, '12 min'],
        [45_000, '45 s'],
        [0, 'Disponible'],
        [-5, 'Disponible'],
    ])('writes %i ms as %s', (ms, label) => {
        expect(formatCountdown(ms)).toBe(label);
    });
});

describe('availability', () => {
    const now = Date.parse('2026-10-20T18:00:00+02:00');

    it('is open when there is no deadline', () => {
        expect(availability(null, now)).toEqual({
            available: true,
            remainingMs: 0,
        });
    });

    it('counts down to a future deadline', () => {
        expect(availability('2026-10-20T20:30:00+02:00', now)).toEqual({
            available: false,
            remainingMs: 9_000_000,
        });
    });

    it('is open once the deadline has passed', () => {
        expect(availability('2026-10-20T17:00:00+02:00', now)).toEqual({
            available: true,
            remainingMs: 0,
        });
    });
});

describe('nextPending ordering', () => {
    it('does not depend on the order the doses come in', () => {
        const later = dose({ id: 21, time: '23:00' });
        const sooner = dose({ id: 22, time: '21:00' });

        expect(nextPending([later, sooner])?.id).toBe(22);
    });
});
