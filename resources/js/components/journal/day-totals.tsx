import { formatNumber } from '@/lib/nutrition';
import type { DayTotals as DayTotalsType } from '@/types/journal';

const MACROS = [
    ['protein', 'Protéines'],
    ['carbs', 'Glucides'],
    ['fat', 'Lipides'],
] as const;

export function DayTotals({ totals }: { totals: DayTotalsType }) {
    return (
        <dl className="grid grid-cols-3 gap-3 text-center">
            {MACROS.map(([key, label]) => {
                const macro = totals[key];

                return (
                    <div key={key}>
                        <dt className="text-xs text-muted-foreground">
                            {label}
                        </dt>
                        <dd className="font-medium tabular-nums">
                            {macro.total === null
                                ? '—'
                                : `${formatNumber(macro.total, 1)} g`}
                        </dd>
                        {macro.partial && (
                            <p className="text-xs text-amber-600 dark:text-amber-400">
                                partiel : {macro.counted}/{totals.entries_count}{' '}
                                entrées
                            </p>
                        )}
                    </div>
                );
            })}
        </dl>
    );
}
