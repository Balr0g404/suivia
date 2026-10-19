import { Head, Link, usePage } from '@inertiajs/react';
import { ChevronRight, Pill, Scale } from 'lucide-react';
import { BudgetRing } from '@/components/journal/budget-ring';
import { DayTotals } from '@/components/journal/day-totals';
import { PageHeader } from '@/components/page-header';
import { ShortcutGrid } from '@/components/shortcut-grid';
import { StatCard } from '@/components/stat-card';
import { DaySummary } from '@/components/transit/day-summary';
import { useModules } from '@/lib/modules';
import { formatNumber } from '@/lib/nutrition';
import { dashboard } from '@/routes';
import { show as journalShow } from '@/routes/journal';
import { show as treatmentsShow } from '@/routes/treatments';
import { edit as editModules } from '@/routes/settings/modules';
import { index as weightIndex } from '@/routes/weight';
import type {
    BudgetSummary,
    DayTotals as DayTotalsType,
} from '@/types/journal';
import type { Auth } from '@/types';
import type { TransitSummary } from '@/types/transit';
import type { DoseSummary } from '@/types/treatments';
import type { BmiProps, WeightLatest } from '@/types/weight';

type Props = {
    today: string;
    budget: BudgetSummary | null;
    totals: DayTotalsType | null;
    transit: TransitSummary | null;
    treatments: DoseSummary | null;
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
    const { auth } = usePage<{ auth: Auth }>().props;
    const { has } = useModules();
    const firstName = auth.user.name.trim().split(/\s+/)[0];
    const hasShortcuts = ['journal', 'transit', 'weight', 'treatments'].some(
        (module) => has(module as Parameters<typeof has>[0]),
    );

    return (
        <>
            <Head title="Accueil" />

            <div className="space-y-6 p-4 md:p-6">
                <PageHeader
                    title={`Bonjour ${firstName}`}
                    description={longDate(today)}
                />

                <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    <div className="min-w-0 space-y-6">
                        {budget && totals && (
                            <Link
                                href={journalShow()}
                                aria-label="Ouvrir le journal"
                                className="grid min-w-0 gap-4 rounded-2xl border bg-card p-4 shadow-soft transition-colors hover:bg-accent/40 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-8"
                            >
                                <BudgetRing budget={budget} size={112} bare />
                                <section
                                    aria-label="Macronutriments du jour"
                                    className="min-w-0"
                                >
                                    <DayTotals totals={totals} compact />
                                </section>
                            </Link>
                        )}

                        {hasShortcuts && (
                            <section
                                aria-label="Mon carnet"
                                className="min-w-0 space-y-3"
                            >
                                <h2 className="font-heading text-xl font-bold">
                                    Mon carnet
                                </h2>
                                <ShortcutGrid className="sm:grid-cols-3" />
                            </section>
                        )}

                        {transit && (
                            <section
                                aria-label="Transit du jour"
                                className="min-w-0 space-y-3 xl:rounded-xl xl:border xl:bg-card xl:p-4 xl:shadow-soft"
                            >
                                <h2 className="font-heading text-lg font-bold">
                                    Transit
                                </h2>
                                <DaySummary summary={transit} />
                            </section>
                        )}

                        {!hasShortcuts && (
                            <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground shadow-soft">
                                Aucun module n’est activé.{' '}
                                <Link
                                    href={editModules()}
                                    className="font-medium text-primary underline underline-offset-4"
                                >
                                    Choisir mes modules
                                </Link>
                            </p>
                        )}
                    </div>
                    <div className="min-w-0 space-y-6">
                        {treatments && treatments.expected > 0 && (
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
                                    className="inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-4"
                                >
                                    Voir les prises du jour
                                    <ChevronRight className="size-4" />
                                </Link>
                            </section>
                        )}

                        {has('weight') && (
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
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Accueil', href: dashboard() }],
};
