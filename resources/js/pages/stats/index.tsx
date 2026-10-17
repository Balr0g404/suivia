import { Head, usePage } from '@inertiajs/react';
import { BarChart3 } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { DailyChart } from '@/components/stats/daily-chart';
import { PeriodPicker } from '@/components/stats/period-picker';
import { SummaryCards } from '@/components/stats/summary-cards';
import { index } from '@/routes/stats';
import type { StatsProps } from '@/types/stats';

export default function StatsIndex({ period, summary, series }: StatsProps) {
    const errors = usePage().props.errors as Record<string, string>;

    return (
        <>
            <Head title="Statistiques" />

            <div className="space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Statistiques"
                    description="Vos calories sur la période, comparées à votre budget. Les jours sans saisie sont exclus des moyennes."
                />

                <PeriodPicker period={period} errors={errors} />

                {summary.tracked_days === 0 ? (
                    <EmptyState
                        icon={BarChart3}
                        title="Aucune saisie sur cette période"
                        description="Choisissez une autre période, ou ajoutez des aliments dans le Journal."
                    />
                ) : (
                    <>
                        <SummaryCards summary={summary} />
                        <DailyChart series={series} />
                    </>
                )}
            </div>
        </>
    );
}

StatsIndex.layout = {
    breadcrumbs: [{ title: 'Statistiques', href: index() }],
};
