import { Head, Link } from '@inertiajs/react';
import { Droplets, NotebookPen, Pill, Plus, Scale } from 'lucide-react';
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
import { show as treatmentsShow } from '@/routes/treatments';
import { index as weightIndex } from '@/routes/weight';
import type {
    BudgetSummary,
    DayTotals as DayTotalsType,
} from '@/types/journal';
import type { TransitSummary } from '@/types/transit';
import type { DoseSummary } from '@/types/treatments';
import type { BmiProps, WeightLatest } from '@/types/weight';

type Props = {
    today: string;
    budget: BudgetSummary;
    totals: DayTotalsType;
    transit: TransitSummary;
    treatments: DoseSummary;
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
    treatments,
    weight,
    bmi,
}: Props) {
    return (
        <>
            <Head title="Aujourd’hui" />

            <div className="space-y-6 p-4 md:p-6">
                <PageHeader title="Aujourd’hui" description={longDate(today)} />

                <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    <div className="min-w-0 space-y-6">
                        <div className="grid min-w-0 gap-4 rounded-xl border bg-card p-4 shadow-soft lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-8">
                            <BudgetRing budget={budget} size={112} bare />
                            <section
                                aria-label="Macronutriments du jour"
                                className="min-w-0"
                            >
                                <DayTotals totals={totals} compact />
                            </section>
                        </div>
                        <section
                            aria-label="Accès rapides"
                            className="grid gap-2 sm:flex sm:flex-wrap sm:gap-3"
                        >
                            <Button
                                asChild
                                size="lg"
                                className="min-h-12 w-full justify-start sm:w-auto"
                            >
                                <Link href={journalShow()}>
                                    <NotebookPen /> Ouvrir le journal
                                </Link>
                            </Button>
                            <Button
                                asChild
                                size="lg"
                                className="min-h-12 w-full justify-start sm:w-auto"
                                variant="secondary"
                            >
                                <Link href={transitShow()}>
                                    <Plus /> <Droplets /> Noter un événement
                                </Link>
                            </Button>
                            <Button
                                asChild
                                size="lg"
                                className="min-h-12 w-full justify-start sm:w-auto"
                                variant="outline"
                            >
                                <Link href={weightIndex()}>
                                    <Scale /> Noter mon poids
                                </Link>
                            </Button>
                        </section>
                        <section
                            aria-label="Transit du jour"
                            className="min-w-0 space-y-3 xl:rounded-xl xl:border xl:bg-card xl:p-4 xl:shadow-soft"
                        >
                            <h2 className="font-heading text-lg font-bold">
                                Transit
                            </h2>
                            <DaySummary summary={transit} />
                        </section>
                    </div>
                    <div className="min-w-0 space-y-6">
                        {treatments.expected > 0 && (
                            <section
                                aria-label="Traitements du jour"
                                className="min-w-0 space-y-3 xl:rounded-xl xl:border xl:bg-card xl:p-4 xl:shadow-soft"
                            >
                                <h2 className="font-heading text-lg font-bold">
                                    Traitements
                                </h2>
                                <dl className="grid gap-3">
                                    <StatCard
                                        icon={Pill}
                                        label="Prises du jour"
                                        value={`${treatments.taken} / ${treatments.expected}`}
                                        hint={
                                            treatments.pending > 0
                                                ? `${treatments.pending} à prendre`
                                                : undefined
                                        }
                                        hintTone="muted"
                                    />
                                </dl>
                                <Link
                                    href={treatmentsShow()}
                                    className="text-sm font-medium text-primary underline underline-offset-4"
                                >
                                    Voir les prises du jour
                                </Link>
                            </section>
                        )}

                        <section
                            aria-label="Poids"
                            className="min-w-0 space-y-3 xl:rounded-xl xl:border xl:bg-card xl:p-4 xl:shadow-soft"
                        >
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
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Aujourd’hui', href: dashboard() }],
};
