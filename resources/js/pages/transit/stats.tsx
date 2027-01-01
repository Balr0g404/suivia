import { Head, Link, usePage } from '@inertiajs/react';
import { BarChart3 } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { PeriodPicker } from '@/components/stats/period-picker';
import { ComparisonCard } from '@/components/transit/comparison-card';
import { StatsCards } from '@/components/transit/stats-cards';
import { TransitChart } from '@/components/transit/stats-chart';
import { TransitTabs } from '@/components/transit/transit-tabs';
import { longDay } from '@/lib/stats';
import { show, stats } from '@/routes/transit';
import type { TransitStatsProps } from '@/types/transit';

const OPTIONS = [
    ['7', '7 jours'],
    ['30', '30 jours'],
    ['90', '90 jours'],
    ['custom', 'Personnalisée'],
] as const;

export default function TransitStats({
    period,
    summary,
    series,
    bands,
    interventions,
    selected,
    before_days,
    comparison,
}: TransitStatsProps) {
    const errors = usePage().props.errors as Record<string, string>;
    const keep: Record<string, string> = { before: String(before_days) };

    if (selected !== null) {
        keep.intervention = String(selected);
    }

    return (
        <>
            <Head title="Statistiques transit" />

            <div className="space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Suivi transit"
                    description="Vos mictions et selles sur la période. Les jours sans événement et les journées exclues ne comptent pas dans les moyennes."
                />
                <TransitTabs />

                <PeriodPicker
                    period={period}
                    errors={errors}
                    url={(query) => stats({ query })}
                    keep={keep}
                    options={OPTIONS}
                />

                {summary.tracked_days === 0 && summary.excluded_days > 0 ? (
                    <EmptyState
                        icon={BarChart3}
                        title="Aucune journée à analyser sur cette période"
                        description={
                            summary.excluded_days > 1
                                ? `${summary.excluded_days} journées exclues des statistiques. Réintégrez-les depuis la page du jour, ou choisissez une autre période.`
                                : '1 journée exclue des statistiques. Réintégrez-la depuis la page du jour, ou choisissez une autre période.'
                        }
                        action={
                            <ul
                                aria-label="Journées exclues"
                                className="flex flex-wrap justify-center gap-x-4"
                                data-test="excluded-dates"
                            >
                                {series
                                    .filter((day) => day.excluded)
                                    .map((day) => (
                                        <li key={day.date}>
                                            <Link
                                                href={show(day.date)}
                                                className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
                                            >
                                                {longDay(day.date)}
                                            </Link>
                                        </li>
                                    ))}
                            </ul>
                        }
                    />
                ) : summary.tracked_days === 0 ? (
                    <EmptyState
                        icon={BarChart3}
                        title="Aucun événement sur cette période"
                        description="Choisissez une autre période, ou notez des mictions et des selles dans le journal."
                    />
                ) : (
                    <>
                        <StatsCards summary={summary} />
                        <TransitChart series={series} bands={bands} />
                    </>
                )}

                <ComparisonCard
                    interventions={interventions}
                    selected={selected}
                    beforeDays={before_days}
                    comparison={comparison}
                    period={period}
                />

                <p className="text-xs text-muted-foreground">
                    Indicateur de suivi, pas un avis médical ni une preuve de
                    causalité.
                </p>
            </div>
        </>
    );
}

TransitStats.layout = {
    breadcrumbs: [{ title: 'Statistiques transit', href: stats() }],
};
