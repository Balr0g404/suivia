import { Head, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { BudgetSummary } from '@/components/journal/budget-summary';
import { DayPickerNav } from '@/components/day-picker-nav';
import { DayTotals } from '@/components/journal/day-totals';
import { GoalProgressList } from '@/components/journal/goal-progress';
import { DuplicateDialog } from '@/components/journal/duplicate-dialog';
import { AddEntryFlow } from '@/components/journal/add-entry-flow';
import { EntryList } from '@/components/journal/entry-list';
import { ListSkeleton } from '@/components/list-skeleton';
import { Button } from '@/components/ui/button';
import { useNavigating } from '@/hooks/use-navigating';
import { useQuickAdd } from '@/lib/quick-add';
import { show } from '@/routes/journal';
import type {
    BudgetSummary as BudgetSummaryType,
    DayTotals as DayTotalsType,
    Entry,
    EntryGroup,
    GoalProgress,
} from '@/types/journal';

type Props = {
    date: string;
    prevDate: string;
    nextDate: string;
    today: string;
    groups: EntryGroup[];
    totals: DayTotalsType;
    goals: GoalProgress[];
    budget: BudgetSummaryType;
};

export default function Journal({
    date,
    today,
    groups,
    totals,
    goals,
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
    useQuickAdd(['meal'], openCreate);

    const openEdit = (entry: Entry) => {
        setEditing(entry);
        setFormOpen(true);
    };

    return (
        <>
            <Head title="Journal" />

            <div className="mx-auto w-full space-y-6 p-4 md:p-6 xl:p-10">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-5">
                    <div>
                        <p className="text-[10px] font-medium tracking-[0.18em] text-muted-foreground">
                            MON ALIMENTATION
                        </p>
                        <h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight md:text-4xl">
                            Journal
                        </h1>
                    </div>
                    <div className="flex w-full min-w-0 items-center justify-between gap-2 sm:w-auto sm:justify-end">
                        <DayPickerNav
                            value={date}
                            today={today}
                            onChange={(day) => router.visit(show(day))}
                        />
                        <Button
                            className="h-9 shrink-0 gap-1.5 px-3 text-xs [@media(pointer:coarse)]:h-11"
                            aria-label="Ajouter à mon journal"
                            onClick={openCreate}
                        >
                            <Plus className="size-4" />
                            Ajouter
                        </Button>
                    </div>
                </header>
                <div className="grid min-w-0 gap-6 border-b pb-6 md:grid-cols-2 md:items-center md:gap-12">
                    <BudgetSummary budget={budget} />
                    <DayTotals totals={totals} compact />
                </div>
                <GoalProgressList goals={goals} />
                <div aria-busy={navigating}>
                    {navigating && <ListSkeleton />}
                    <div hidden={navigating}>
                        <EntryList
                            key={date}
                            groups={groups}
                            onCreate={openCreate}
                            onEdit={openEdit}
                            onDuplicate={setDuplicating}
                        />
                    </div>
                </div>
            </div>

            <AddEntryFlow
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
