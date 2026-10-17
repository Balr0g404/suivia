import { Head } from '@inertiajs/react';
import { PageHeader } from '@/components/page-header';
import { BmiCard, WeightSummary } from '@/components/weight/weight-summary';
import { GoalCard } from '@/components/weight/goal-card';
import { WeightChart } from '@/components/weight/weight-chart';
import { WeightForm } from '@/components/weight/weight-form';
import { WeightHistory } from '@/components/weight/weight-history';
import { WeightPeriodPicker } from '@/components/weight/weight-period-picker';
import { index } from '@/routes/weight';
import type { WeightProps } from '@/types/weight';

export default function WeightIndex({
    today,
    period,
    latest,
    summary,
    series,
    entries,
    height_cm,
    bmi,
    goal,
}: WeightProps) {
    return (
        <>
            <Head title="Poids" />

            <div className="space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Poids"
                    description="Vos pesées, leur évolution et votre indice de masse corporelle."
                />

                <div className="grid gap-6 xl:grid-cols-[minmax(16rem,18rem)_minmax(0,1fr)] xl:items-start xl:gap-8">
                    <div className="min-w-0 space-y-4">
                        <WeightForm today={today} />
                        <BmiCard bmi={bmi} heightCm={height_cm} />
                        <GoalCard
                            goal={goal}
                            today={today}
                            hasWeighing={latest !== null}
                        />
                    </div>

                    <div className="min-w-0 space-y-6">
                        <WeightPeriodPicker period={period} />
                        <WeightSummary summary={summary} latest={latest} />
                        <WeightChart
                            series={series}
                            targetKg={goal?.target_kg ?? null}
                        />
                        <WeightHistory entries={entries} />
                    </div>
                </div>
            </div>
        </>
    );
}

WeightIndex.layout = {
    breadcrumbs: [{ title: 'Poids', href: index() }],
};
