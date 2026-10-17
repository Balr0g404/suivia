import { formatNumber } from '@/lib/nutrition';
import { monthLabel } from '@/lib/stats';
import type { MonthRow } from '@/types/stats';

export function MonthlyTotals({ months }: { months: MonthRow[] }) {
    if (months.length === 0) {
        return null;
    }

    return (
        <section aria-label="Total par mois" className="space-y-3">
            <h2 className="font-heading text-lg font-bold">Total par mois</h2>
            <ul className="divide-y rounded-xl border bg-card shadow-soft">
                {months.map((month) => (
                    <li
                        key={month.month}
                        className="flex items-center gap-3 p-3"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="font-medium capitalize">
                                {monthLabel(month.month)}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                                {month.tracked_days} jour
                                {month.tracked_days > 1 ? 's' : ''} suivi
                                {month.tracked_days > 1 ? 's' : ''} ·{' '}
                                {formatNumber(month.avg_per_tracked_day)} kcal
                                par jour suivi
                            </p>
                        </div>
                        <p className="font-heading font-bold tabular-nums">
                            {formatNumber(month.total_kcal)} kcal
                        </p>
                    </li>
                ))}
            </ul>
        </section>
    );
}
