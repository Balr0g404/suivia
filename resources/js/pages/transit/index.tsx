import { Head } from '@inertiajs/react';
import { Droplets, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DateNav } from '@/components/journal/date-nav';
import { DaySummary } from '@/components/transit/day-summary';
import { NightSettingsDialog } from '@/components/transit/night-settings-dialog';
import { TransitTabs } from '@/components/transit/transit-tabs';
import { EventForm } from '@/components/transit/event-form';
import { EventTimeline } from '@/components/transit/event-timeline';
import { ListSkeleton } from '@/components/list-skeleton';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { useNavigating } from '@/hooks/use-navigating';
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

    const onAdd = (type: TransitType) => {
        setFormNow(
            advanceLocal(now, Date.now() - (loadedAt.current ?? Date.now())),
        );
        setEditing(null);
        setFormType(type);
        setFormOpen(true);
    };
    const onEdit = (event: TransitEvent) => {
        setEditing(event);
        setFormType(event.type);
        setFormOpen(true);
    };

    return (
        <>
            <Head title="Suivi transit" />

            <div className="space-y-6 p-4 pb-32 md:p-6 md:pb-28">
                <PageHeader
                    title="Suivi transit"
                    description="Mictions et selles de la journée."
                    actions={
                        <>
                            <NightSettingsDialog night={night} />
                            <DateNav
                                date={date}
                                prevDate={prevDate}
                                nextDate={nextDate}
                                today={today}
                                hrefFor={show}
                            />
                        </>
                    }
                />
                <TransitTabs />

                <div className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:items-start lg:gap-8">
                    <div className="lg:sticky lg:top-6">
                        <DaySummary summary={summary} />
                    </div>
                    <div aria-busy={navigating}>
                        {navigating ? (
                            <ListSkeleton />
                        ) : (
                            <EventTimeline events={events} onEdit={onEdit} />
                        )}
                    </div>
                </div>
            </div>

            <div className="fixed inset-x-0 bottom-16 z-20 flex gap-3 border-t bg-background/95 p-3 backdrop-blur md:bottom-0 md:left-auto md:border-0 md:bg-transparent md:p-6 md:backdrop-blur-none">
                <Button
                    size="lg"
                    className="flex-1 shadow-lg md:flex-none"
                    onClick={() => onAdd('void')}
                >
                    <Plus /> <Droplets /> Miction
                </Button>
                <Button
                    size="lg"
                    variant="secondary"
                    className="flex-1 shadow-lg md:flex-none"
                    onClick={() => onAdd('stool')}
                >
                    <Plus /> Selle
                </Button>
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
