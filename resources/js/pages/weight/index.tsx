import { Head } from '@inertiajs/react';
import {
    BmiCard,
    WeightSummary,
    WeightLatestSummary,
} from '@/components/weight/weight-summary';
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

            <div className="space-y-7 p-4 md:p-6 xl:p-10">
                <header>
                    <p className="text-[10px] font-medium tracking-[0.18em] text-muted-foreground">
                        MON SUIVI
                    </p>
                    <h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight md:text-4xl">
                        Mon poids
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Prendre du recul sur votre évolution.
                    </p>
                </header>
                <WeightForm today={today} />
                <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_13rem] xl:gap-8">
                    <div className="min-w-0 space-y-6">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <WeightLatestSummary
                                summary={summary}
                                latest={latest}
                            />
                            <WeightPeriodPicker period={period} />
                        </div>
                        <WeightChart
                            series={series}
                            targetKg={goal?.target_kg ?? null}
                        />
                        {series.length === 0 && (
                            <div className="border-b py-8">
                                <h2 className="font-semibold">
                                    La première mesure suffit pour commencer.
                                </h2>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    Enregistrez votre poids ci-dessus. Votre
                                    courbe se dessinera au fil des pesées.
                                </p>
                            </div>
                        )}
                        <WeightSummary summary={summary} />
                        <WeightHistory entries={entries} />
                    </div>
                    <aside
                        className="min-w-0 space-y-6 xl:border-l xl:pl-6"
                        aria-label="Objectif et indice de masse corporelle"
                    >
                        <GoalCard
                            goal={goal}
                            today={today}
                            hasWeighing={latest !== null}
                        />
                        <BmiCard bmi={bmi} heightCm={height_cm} />
                    </aside>
                </div>
            </div>
        </>
    );
}

WeightIndex.layout = {
    breadcrumbs: [{ title: 'Poids', href: index() }],
};
