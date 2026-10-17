import { describe, expect, it } from 'vite-plus/test';
import { MEALS, parisDate, parisTime, suggestMeal } from './meals';

describe('suggestMeal', () => {
    it.each([
        ['00:00', 'petit-dejeuner'],
        ['10:59', 'petit-dejeuner'],
        ['11:00', 'dejeuner'],
        ['14:59', 'dejeuner'],
        ['15:00', 'gouter'],
        ['17:59', 'gouter'],
        ['18:00', 'diner'],
        ['23:59', 'diner'],
    ])('%s -> %s', (time, meal) => {
        expect(suggestMeal(time)).toBe(meal);
    });
});

describe('MEALS', () => {
    it('lists the five meals in day order with French labels', () => {
        expect(MEALS.map((meal) => meal.label)).toEqual([
            'Petit-déjeuner',
            'Déjeuner',
            'Goûter',
            'Dîner',
            'Autre',
        ]);
        expect(MEALS.map((meal) => meal.value)).toEqual([
            'petit-dejeuner',
            'dejeuner',
            'gouter',
            'diner',
            'autre',
        ]);
    });
});

describe('Paris clock', () => {
    it('uses summer time', () => {
        expect(parisTime(new Date('2026-07-17T12:32:00Z'))).toBe('14:32');
        expect(parisDate(new Date('2026-07-17T23:30:00Z'))).toBe('2026-07-18');
    });

    it('uses winter time', () => {
        expect(parisTime(new Date('2026-12-17T12:32:00Z'))).toBe('13:32');
    });

    it('pads the hour at midnight', () => {
        expect(parisTime(new Date('2026-12-17T23:05:00Z'))).toBe('00:05');
    });
});
