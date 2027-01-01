import { formatNumber } from '@/lib/nutrition';
import type { BudgetSummary } from '@/types/journal';
import type { DoseSummary } from '@/types/treatments';
import type { WeightLatest } from '@/types/weight';

/** A figure and the words that follow it, on one line of the home page. */
export type RowText = { value: string; unit: string };

export function budgetRow(budget: BudgetSummary): RowText {
    if (budget.kcal === null || budget.remaining === null) {
        return {
            value: formatNumber(budget.consumed),
            unit: 'kcal consommées',
        };
    }

    return budget.remaining < 0
        ? {
              value: formatNumber(-budget.remaining),
              unit: `kcal au-dessus du budget de ${formatNumber(budget.kcal)}`,
          }
        : {
              value: formatNumber(budget.remaining),
              unit: `kcal restantes sur ${formatNumber(budget.kcal)}`,
          };
}

/** Null when no dose is expected today. */
export function dosesRow(doses: DoseSummary): RowText | null {
    if (doses.expected === 0) {
        return null;
    }

    return {
        value: `${doses.taken} / ${doses.expected}`,
        unit: [
            doses.expected > 1 ? 'prises' : 'prise',
            doses.pending > 0 && `${doses.pending} à prendre`,
            doses.skipped > 0 &&
                `${doses.skipped} sautée${doses.skipped > 1 ? 's' : ''}`,
        ]
            .filter(Boolean)
            .join(', '),
    };
}

function ageLabel(days: number): string {
    if (days === 0) {
        return 'aujourd’hui';
    }

    return days === 1 ? 'hier' : `il y a ${days} jours`;
}

function changeLabel(delta: number): string {
    const rounded = Math.round(Math.abs(delta) * 10) / 10;

    if (rounded === 0) {
        return 'stable';
    }

    return `${delta > 0 ? '+' : '−'}${formatNumber(rounded, 1)} kg`;
}

export function weightRow(
    weight: WeightLatest & { delta_kg: number | null },
): RowText {
    return {
        value: formatNumber(weight.weight_kg, 1),
        unit: [
            'kg',
            ageLabel(weight.days_ago),
            weight.delta_kg !== null && changeLabel(weight.delta_kg),
        ]
            .filter(Boolean)
            .join(', '),
    };
}
