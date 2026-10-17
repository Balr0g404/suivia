import {
    CalendarCheck,
    CalendarX2,
    Flame,
    Scale,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { StatCard } from '@/components/stat-card';
import { formatNumber } from '@/lib/nutrition';
import { longDay } from '@/lib/stats';
import type { StatsSummary } from '@/types/stats';

const kcal = (value: number | null, digits = 0) =>
    value === null ? '—' : `${formatNumber(value, digits)} kcal`;

export function SummaryCards({ summary }: { summary: StatsSummary }) {
    const gap = summary.cumulative_gap;

    return (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatCard
                icon={CalendarCheck}
                label="Jours suivis"
                value={`${summary.tracked_days} / ${summary.window_days}`}
            />
            <StatCard
                icon={CalendarX2}
                label="Jours sans saisie"
                value={String(summary.untracked_days)}
            />
            <StatCard
                icon={Flame}
                label="Moyenne par jour suivi"
                value={kcal(summary.avg_kcal)}
                hintTone="muted"
                hint={
                    summary.avg_budget === null
                        ? undefined
                        : `budget moyen ${formatNumber(summary.avg_budget)} kcal`
                }
            />
            <StatCard
                icon={TrendingDown}
                label="Jour le plus léger"
                value={kcal(summary.min?.kcal ?? null)}
                hintTone="muted"
                hint={summary.min ? longDay(summary.min.date) : undefined}
            />
            <StatCard
                icon={TrendingUp}
                label="Jour le plus chargé"
                value={kcal(summary.max?.kcal ?? null)}
                hintTone="muted"
                hint={summary.max ? longDay(summary.max.date) : undefined}
            />
            <StatCard
                icon={Scale}
                label="Écart cumulé au budget"
                value={
                    gap === null
                        ? '—'
                        : `${gap > 0 ? '+' : ''}${formatNumber(gap)} kcal`
                }
                hintTone="muted"
                hint={
                    gap === null
                        ? 'Aucun budget applicable'
                        : `${summary.days_over} jour${summary.days_over > 1 ? 's' : ''} au-dessus du budget · ${gap >= 0 ? 'économie' : 'dépassement'}`
                }
            />
        </dl>
    );
}
