import { Head } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { BudgetGauge } from '@/components/journal/budget-gauge';
import { DateNav } from '@/components/journal/date-nav';
import { DayTotals } from '@/components/journal/day-totals';
import { EntryList } from '@/components/journal/entry-list';
import { Button } from '@/components/ui/button';
import { show } from '@/routes/journal';
import type {
    BudgetSummary,
    DayTotals as DayTotalsType,
    EntryGroup,
} from '@/types/journal';

type Props = {
    date: string;
    prevDate: string;
    nextDate: string;
    today: string;
    groups: EntryGroup[];
    totals: DayTotalsType;
    budget: BudgetSummary;
};

export default function Journal({
    date,
    prevDate,
    nextDate,
    today,
    groups,
    totals,
    budget,
}: Props) {
    return (
        <>
            <Head title="Journal" />

            <div className="mx-auto w-full max-w-2xl space-y-6 p-4 pb-28">
                <h1 className="sr-only">Journal du {date}</h1>

                <DateNav
                    date={date}
                    prevDate={prevDate}
                    nextDate={nextDate}
                    today={today}
                />
                <BudgetGauge budget={budget} />
                <DayTotals totals={totals} />
                <EntryList
                    groups={groups}
                    onEdit={() => undefined}
                    onDuplicate={() => undefined}
                />
            </div>

            <Button
                size="icon"
                aria-label="Ajouter un aliment"
                className="fixed right-4 bottom-4 z-20 size-14 rounded-full shadow-lg md:right-6 md:bottom-6"
                onClick={() => undefined}
            >
                <Plus className="size-6" />
            </Button>
        </>
    );
}

Journal.layout = {
    breadcrumbs: [{ title: 'Journal', href: show() }],
};
