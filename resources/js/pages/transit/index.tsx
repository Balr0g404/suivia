import { Head } from '@inertiajs/react';
import { Droplets, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DateNav } from '@/components/journal/date-nav';
import { DaySummary } from '@/components/transit/day-summary';
import {
    ExcludeDayDialog,
    ExcludedDayNotice,
} from '@/components/transit/excluded-day';
import { NightSettingsDialog } from '@/components/transit/night-settings-dialog';
import { TransitTabs } from '@/components/transit/transit-tabs';
import { EventForm } from '@/components/transit/event-form';
import { EventTimeline } from '@/components/transit/event-timeline';
import { ListSkeleton } from '@/components/list-skeleton';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { useNavigating } from '@/hooks/use-navigating';
import { useQuickAdd } from '@/lib/quick-add';
import { advanceLocal } from '@/lib/transit';
import { show } from '@/routes/transit';
import type {
    NightWindow,
    TransitEvent,
    TransitSummary,
    TransitType,
} from '@/types/transit';

type Props = {
    date: string;
    prevDate: string;
    nextDate: string;
    today: string;
    now: string;
    night: NightWindow;
    excluded: boolean;
    events: TransitEvent[];
    summary: TransitSummary;
};

export default function TransitIndex({
    date,
    prevDate,
    nextDate,
    today,
    now,
    night,
    excluded,
    events,
    summary,
}: Props) {
    const navigating = useNavigating();
    const [formOpen, setFormOpen] = useState(false);
    const [formType, setFormType] = useState<TransitType>('void');
    const [editing, setEditing] = useState<TransitEvent | null>(null);

    // `now` is computed server-side once per visit: keep a client offset so a
    // tab left open for hours still pre-fills the current time.
    const loadedAt = useRef<number | null>(null);
    const [formNow, setFormNow] = useState(now);

    useEffect(() => {
        loadedAt.current = Date.now();
    }, [now]);

    // Excluding or restoring removes the control that was just used: move the
    // focus to the one that replaces it. Changing day must not move it.
    const shown = useRef({ date, excluded });

    useEffect(() => {
        const previous = shown.current;
        shown.current = { date, excluded };

        if (previous.date === date && previous.excluded !== excluded) {
            document
                .querySelector<HTMLElement>(
                    excluded
                        ? '[data-test="excluded-day"] button'
                        : '[data-test="exclude-day"]',
                )
                ?.focus();
        }
    }, [date, excluded]);

    const onAdd = (type: TransitType) => {
        setFormNow(
            advanceLocal(now, Date.now() - (loadedAt.current ?? Date.now())),
        );
        setEditing(null);
        setFormType(type);
        setFormOpen(true);
    };
    useQuickAdd(['void', 'stool'], (kind) => onAdd(kind));

    const onEdit = (event: TransitEvent) => {
        setEditing(event);
        setFormType(event.type);
        setFormOpen(true);
    };

    return (
        <>
            <Head title="Suivi transit" />

            <div className="mx-auto w-full max-w-4xl space-y-4 p-4 md:space-y-6 md:p-6">
                <PageHeader
                    title="Suivi transit"
                    description="Mictions et selles de la journée."
                />
                <TransitTabs />
                <div className="flex items-center justify-between gap-2">
                    <DateNav
                        date={date}
                        prevDate={prevDate}
                        nextDate={nextDate}
                        today={today}
                        hrefFor={show}
                    />
                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                        {!excluded && date <= today && (
                            <ExcludeDayDialog date={date} />
                        )}
                        <NightSettingsDialog night={night} />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:flex">
                    <Button
                        className="min-h-12 sm:min-h-11"
                        onClick={() => onAdd('void')}
                    >
                        <Plus /> <Droplets /> Miction
                    </Button>
                    <Button
                        className="min-h-12 sm:min-h-11"
                        variant="secondary"
                        onClick={() => onAdd('stool')}
                    >
                        <Plus /> Selle
                    </Button>
                </div>
                {excluded && <ExcludedDayNotice date={date} />}
                <DaySummary summary={summary} />
                <div aria-busy={navigating}>
                    {navigating ? (
                        <ListSkeleton />
                    ) : (
                        <EventTimeline events={events} onEdit={onEdit} />
                    )}
                </div>
            </div>

            <EventForm
                open={formOpen}
                type={formType}
                event={editing}
                date={date}
                today={today}
                now={formNow}
                night={night}
                onOpenChange={setFormOpen}
            />
        </>
    );
}

TransitIndex.layout = {
    breadcrumbs: [{ title: 'Suivi transit', href: show() }],
};
