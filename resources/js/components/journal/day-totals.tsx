import { Beef, Droplet, Wheat } from 'lucide-react';
import { StatCard } from '@/components/stat-card';
import { formatNumber } from '@/lib/nutrition';
import type { DayTotals as DayTotalsType } from '@/types/journal';

const MACROS = [
    ['protein', 'Protéines', Beef],
    ['carbs', 'Glucides', Wheat],
    ['fat', 'Lipides', Droplet],
] as const;

export function DayTotals({
    totals,
    compact = false,
}: {
    totals: DayTotalsType;
    compact?: boolean;
}) {
    return (
        <dl className="grid min-w-0 grid-cols-3 gap-2 sm:gap-3">
            {MACROS.map(([key, label, icon]) => {
                const macro = totals[key];

                if (compact) {
                    return (
                        <div key={key} className="min-w-0">
                            <dt className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <span
                                    className={`size-1.5 shrink-0 rounded-full ${key === 'protein' ? 'bg-budget-under' : key === 'carbs' ? 'bg-chart-1' : 'bg-budget-near'}`}
                                />
                                {label}
                            </dt>
                            <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums md:text-2xl">
                                {macro.total === null
                                    ? '—'
                                    : formatNumber(macro.total, 1)}
                                {macro.total !== null && (
                                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                                        g
                                    </span>
                                )}
                            </dd>
                            {macro.partial && (
                                <dd className="mt-1 text-[11px] text-muted-foreground">
                                    partiel : {macro.counted}/
                                    {totals.entries_count} entrées
                                </dd>
                            )}
                        </div>
                    );
                }
                return (
                    <StatCard
                        key={key}
                        icon={icon}
                        label={label}
                        value={
                            macro.total === null
                                ? '—'
                                : `${formatNumber(macro.total, 1)} g`
                        }
                        hint={
                            macro.partial
                                ? `partiel : ${macro.counted}/${totals.entries_count} entrées`
                                : undefined
                        }
                    />
                );
            })}
        </dl>
    );
}
