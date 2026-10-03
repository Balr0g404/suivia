import { formatNumber } from '@/lib/nutrition';
import type { BudgetSummary } from '@/types/journal';

const BAR_COLOR: Record<BudgetSummary['status'], string> = {
    none: 'bg-muted-foreground/40',
    under: 'bg-emerald-500',
    near: 'bg-amber-500',
    over: 'bg-red-500',
};

export function BudgetGauge({ budget }: { budget: BudgetSummary }) {
    const percent =
        budget.ratio === null
            ? 0
            : Math.min(100, Math.round(budget.ratio * 100));

    return (
        <section aria-label="Budget calorique" className="space-y-2">
            <div className="flex items-baseline justify-between">
                <p className="text-3xl font-semibold tabular-nums">
                    {formatNumber(budget.consumed)}
                    <span className="ml-1 text-base font-normal text-muted-foreground">
                        {budget.kcal === null
                            ? 'kcal'
                            : `/ ${formatNumber(budget.kcal)} kcal`}
                    </span>
                </p>
                <p className="text-sm text-muted-foreground">
                    {budget.remaining === null
                        ? 'Aucun budget défini'
                        : budget.remaining >= 0
                          ? `Reste ${formatNumber(budget.remaining)} kcal`
                          : `Dépassement de ${formatNumber(-budget.remaining)} kcal`}
                </p>
            </div>
            <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-label="Budget consommé"
                className="h-3 overflow-hidden rounded-full bg-muted"
            >
                <div
                    className={`h-full transition-all ${BAR_COLOR[budget.status]}`}
                    style={{ width: `${percent}%` }}
                />
            </div>
        </section>
    );
}
