import { Head, Link } from '@inertiajs/react';
import { Droplets, NotebookPen, Plus } from 'lucide-react';
import { BudgetRing } from '@/components/journal/budget-ring';
import { DayTotals } from '@/components/journal/day-totals';
import { PageHeader } from '@/components/page-header';
import { DaySummary } from '@/components/transit/day-summary';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { show as journalShow } from '@/routes/journal';
import { show as transitShow } from '@/routes/transit';
import type {
    BudgetSummary,
    DayTotals as DayTotalsType,
} from '@/types/journal';
import type { TransitSummary } from '@/types/transit';

type Props = {
    today: string;
    budget: BudgetSummary;
    totals: DayTotalsType;
    transit: TransitSummary;
};

const longDate = (iso: string) =>
    new Intl.DateTimeFormat('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
    }).format(new Date(`${iso}T00:00:00Z`));

export default function Dashboard({ today, budget, totals, transit }: Props) {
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
