import { Beef, Droplet, Wheat } from 'lucide-react';
import { StatCard } from '@/components/stat-card';
import { formatNumber } from '@/lib/nutrition';
import type { DayTotals as DayTotalsType } from '@/types/journal';

const MACROS = [
    ['protein', 'Protéines', Beef],
    ['carbs', 'Glucides', Wheat],
    ['fat', 'Lipides', Droplet],
] as const;

export function DayTotals({ totals }: { totals: DayTotalsType }) {
    return (
        <dl className="grid min-w-0 grid-cols-3 gap-2 sm:gap-3">
            {MACROS.map(([key, label, icon]) => {
                const macro = totals[key];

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
