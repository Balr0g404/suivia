import { Head } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { BudgetRing } from '@/components/journal/budget-ring';
import { DateNav } from '@/components/journal/date-nav';
import { DayTotals } from '@/components/journal/day-totals';
import { DuplicateDialog } from '@/components/journal/duplicate-dialog';
import { EntryForm } from '@/components/journal/entry-form';
import { EntryList } from '@/components/journal/entry-list';
import { ListSkeleton } from '@/components/list-skeleton';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { useNavigating } from '@/hooks/use-navigating';
import { show } from '@/routes/journal';
import type {
    BudgetSummary,
    DayTotals as DayTotalsType,
    Entry,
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
    const navigating = useNavigating();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Entry | null>(null);
    const [duplicating, setDuplicating] = useState<Entry | null>(null);

    const openCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };
    const openEdit = (entry: Entry) => {
        setEditing(entry);
        setFormOpen(true);
    };

    return (
        <>
            <Head title="Journal" />

            <div className="space-y-6 p-4 pb-28 md:p-6 md:pb-28">
                <PageHeader
                    title="Journal"
                    description="Ce que vous avez mangé, jour après jour."
                    actions={
                        <DateNav
                            date={date}
                            prevDate={prevDate}
                            nextDate={nextDate}
                            today={today}
                            hrefFor={show}
                        />
                    }
                />

                <div className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:items-start lg:gap-8">
                    <div className="space-y-4 lg:sticky lg:top-6">
                        <BudgetRing budget={budget} />
                        <DayTotals totals={totals} />
                    </div>
                    <div aria-busy={navigating}>
                        {navigating ? (
                            <ListSkeleton />
                        ) : (
                            <EntryList
                                groups={groups}
                                onEdit={openEdit}
                                onDuplicate={setDuplicating}
                            />
                        )}
                    </div>
                </div>
            </div>

            <Button
                size="lg"
                aria-label="Ajouter un aliment"
                className="fixed right-4 bottom-20 z-20 h-14 rounded-full px-5 shadow-lg md:right-6 md:bottom-6"
                onClick={openCreate}
            >
                <Plus className="size-6" />
                <span className="hidden md:inline">Ajouter un aliment</span>
            </Button>

            <EntryForm
                open={formOpen}
                onOpenChange={setFormOpen}
                date={date}
                entry={editing}
            />
            <DuplicateDialog
                key={duplicating?.id ?? 'none'}
                entry={duplicating}
                today={today}
                onOpenChange={(open) => !open && setDuplicating(null)}
            />
        </>
    );
}

Journal.layout = {
    breadcrumbs: [{ title: 'Journal', href: show() }],
};
