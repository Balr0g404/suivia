import { Head, Link } from '@inertiajs/react';
import { Droplets, NotebookPen, Plus, Scale } from 'lucide-react';
import { BudgetRing } from '@/components/journal/budget-ring';
import { DayTotals } from '@/components/journal/day-totals';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { DaySummary } from '@/components/transit/day-summary';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/lib/nutrition';
import { dashboard } from '@/routes';
import { show as journalShow } from '@/routes/journal';
import { show as transitShow } from '@/routes/transit';
import { index as weightIndex } from '@/routes/weight';
import type {
    BudgetSummary,
    DayTotals as DayTotalsType,
} from '@/types/journal';
import type { TransitSummary } from '@/types/transit';
import type { BmiProps, WeightLatest } from '@/types/weight';

type Props = {
    today: string;
    budget: BudgetSummary;
    totals: DayTotalsType;
    transit: TransitSummary;
    weight: (WeightLatest & { delta_kg: number | null }) | null;
    bmi: BmiProps | null;
};

const longDate = (iso: string) =>
    new Intl.DateTimeFormat('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
    }).format(new Date(`${iso}T00:00:00Z`));

export default function Dashboard({
    today,
    budget,
    totals,
    transit,
    weight,
    bmi,
}: Props) {
    return (
        <>
            <Head title="Aujourd’hui" />

            <div className="space-y-6 p-4 md:p-6">
                <PageHeader title="Aujourd’hui" description={longDate(today)} />

                <div className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:items-start lg:gap-8">
                    <BudgetRing budget={budget} />

                    <div className="space-y-6">
                        <section
                            aria-label="Macronutriments du jour"
                            className="space-y-3"
                        >
                            <h2 className="font-heading text-lg font-bold">
                                Macronutriments
                            </h2>
                            <DayTotals totals={totals} />
                        </section>

                        <section
                            aria-label="Transit du jour"
                            className="space-y-3"
                        >
                            <h2 className="font-heading text-lg font-bold">
                                Transit
                            </h2>
                            <DaySummary summary={transit} />
                        </section>

                        <section aria-label="Poids" className="space-y-3">
                            <h2 className="font-heading text-lg font-bold">
                                Poids
                            </h2>
                            {weight === null ? (
                                <p className="text-sm text-muted-foreground">
                                    Aucune pesée.{' '}
                                    <Link
                                        href={weightIndex()}
                                        className="font-medium text-primary underline underline-offset-4"
                                    >
                                        Ajouter votre poids
                                    </Link>
                                </p>
                            ) : (
                                <dl className="grid grid-cols-2 gap-3">
                                    <StatCard
                                        icon={Scale}
                                        label="Dernier poids"
                                        value={`${formatNumber(weight.weight_kg, 1)} kg`}
                                        hint={
                                            weight.days_ago === 0
                                                ? 'aujourd’hui'
                                                : `il y a ${weight.days_ago} jour${weight.days_ago > 1 ? 's' : ''}${weight.delta_kg === null ? '' : ` · ${weight.delta_kg > 0 ? '+' : ''}${formatNumber(weight.delta_kg, 1)} kg`}`
                                        }
                                        hintTone="muted"
                                    />
                                    <StatCard
                                        icon={Scale}
                                        label="IMC"
                                        value={
                                            bmi === null
                                                ? '—'
                                                : formatNumber(bmi.value, 1)
                                        }
                                        hint={
                                            bmi === null
                                                ? 'Taille non renseignée'
                                                : bmi.label
                                        }
                                        hintTone="muted"
                                    />
                                </dl>
                            )}
                        </section>

                        <section
                            aria-label="Accès rapides"
                            className="flex flex-wrap gap-3"
                        >
                            <Button asChild size="lg">
                                <Link href={journalShow()}>
                                    <NotebookPen /> Ouvrir le journal
                                </Link>
                            </Button>
                            <Button asChild size="lg" variant="secondary">
                                <Link href={transitShow()}>
                                    <Plus /> <Droplets /> Noter un événement
                                </Link>
                            </Button>
                            <Button asChild size="lg" variant="outline">
                                <Link href={weightIndex()}>
                                    <Scale /> Noter mon poids
                                </Link>
                            </Button>
                        </section>
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Aujourd’hui', href: dashboard() }],
};
