import { Link } from '@inertiajs/react';
import { budgetLabel } from '@/components/journal/budget-ring';
import { formatNumber } from '@/lib/nutrition';
import { index as budgetIndex } from '@/routes/budget';
import type { BudgetSummary as Summary } from '@/types/journal';

export function BudgetSummary({ budget }: { budget: Summary }) {
    const over = budget.remaining !== null && budget.remaining < 0;
    const value =
        budget.remaining === null
            ? budget.consumed
            : Math.abs(budget.remaining);
    const progress = Math.min(100, Math.max(0, (budget.ratio ?? 0) * 100));
    return (
        <section aria-label="Budget calorique" className="min-w-0">
            <p className="text-[10px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                {budget.remaining === null
                    ? 'Calories consommées'
                    : over
                      ? 'Dépassement'
                      : 'Il vous reste'}
            </p>
            <p
                className={`mt-1 font-heading text-5xl leading-tight font-extrabold tracking-tighter tabular-nums md:text-6xl ${over ? 'text-budget-over' : ''}`}
            >
                {formatNumber(value)}
                <span className="ml-2 font-sans text-sm font-normal tracking-normal text-muted-foreground">
                    kcal
                </span>
            </p>
            <div className="mt-3 flex flex-wrap justify-between gap-x-5 gap-y-1 text-xs text-muted-foreground md:justify-start">
                <span>
                    <strong className="font-medium text-foreground">
                        {formatNumber(budget.consumed)}
                    </strong>{' '}
                    kcal consommées
                </span>
                {budget.kcal === null ? (
                    <Link
                        href={budgetIndex()}
                        className="text-primary underline underline-offset-4"
                    >
                        Définir un budget
                    </Link>
                ) : (
                    <span>
                        Budget{' '}
                        <strong className="font-medium text-foreground">
                            {formatNumber(budget.kcal)}
                        </strong>{' '}
                        kcal
                    </span>
                )}
            </div>
            {budget.ratio !== null && (
                <div
                    role="progressbar"
                    aria-label={budgetLabel(budget)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    aria-valuetext={`${formatNumber(budget.ratio * 100)} % du budget`}
                    className="mt-4 h-1.5 max-w-sm overflow-hidden rounded-full bg-muted"
                >
                    <div
                        className={`h-full rounded-full ${over ? 'bg-budget-over' : budget.status === 'near' ? 'bg-budget-near' : 'bg-primary'}`}
                        style={{ width: `${progress}%` }}
                    />
                </div>
            )}
        </section>
    );
}
