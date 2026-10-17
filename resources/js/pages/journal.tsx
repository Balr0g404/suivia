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

            <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Journal"
                    description="Ce que vous avez mangé, jour après jour."
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <DateNav
                        date={date}
                        prevDate={prevDate}
                        nextDate={nextDate}
                        today={today}
                        hrefFor={show}
                    />
                    <Button className="min-h-11" onClick={openCreate}>
                        <Plus /> Ajouter un aliment
                    </Button>
                </div>
                <div className="grid min-w-0 gap-3 md:grid-cols-2 md:items-center">
                    <BudgetRing budget={budget} size={112} />
                    <DayTotals totals={totals} />
                </div>
                <div aria-busy={navigating}>
                    {navigating ? (
                        <ListSkeleton />
                    ) : (
                        <EntryList
                            groups={groups}
                            onCreate={openCreate}
                            onEdit={openEdit}
                            onDuplicate={setDuplicating}
                        />
                    )}
                </div>
            </div>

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
