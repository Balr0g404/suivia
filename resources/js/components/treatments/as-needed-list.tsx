import { router } from '@inertiajs/react';
import { Check, Plus, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import TreatmentDoseController from '@/actions/App/Http/Controllers/TreatmentDoseController';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { availability, formatCountdown } from '@/lib/pillbox';
import type { AsNeeded } from '@/types/treatments';

const clock = (iso: string) =>
    new Date(iso).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
    });

/** The current time, refreshed every second while a countdown is running. */
function useNow(running: boolean): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!running) {
            return;
        }

        setNow(Date.now());
        const timer = setInterval(() => setNow(Date.now()), 1000);

        return () => clearInterval(timer);
    }, [running]);

    return now;
}

/** One-off medication (painkiller, anti-inflammatory…): the intakes of the day and the time left before the next allowed one. */
export function AsNeededList({
    items,
    date,
    today,
}: {
    items: AsNeeded[];
    date: string;
    today: string;
}) {
    const isToday = date === today;
    const [asking, setAsking] = useState<AsNeeded | null>(null);
    const counting =
        isToday &&
        items.some(
            (item) => !availability(item.available_at, Date.now()).available,
        );
    const now = useNow(counting);

    const noteIntake = (item: AsNeeded) =>
        router.post(
            TreatmentDoseController.store.url(item.id),
            {},
            { preserveScroll: true, onSuccess: () => setAsking(null) },
        );

    return (
        <section className="space-y-2">
            <h2 className="text-lg font-bold">Prise ponctuelle</h2>
            <ul className="divide-y rounded-xl border bg-card shadow-soft">
                {items.map((item) => {
                    const { available, remainingMs } = availability(
                        item.available_at,
                        now,
                    );

                    return (
                        <li
                            key={item.id}
                            className="flex flex-wrap items-center gap-3 p-4"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="font-medium [overflow-wrap:anywhere]">
                                    {item.name}
                                    {item.dose && (
                                        <span className="font-normal text-muted-foreground">
                                            {' '}
                                            · {item.dose}
                                        </span>
                                    )}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    {item.intakes.length === 0
                                        ? 'Aucune prise notée'
                                        : `Prises : ${item.intakes.map((intake) => intake.time).join(', ')}`}
                                </p>
                                {isToday && item.available_at && (
                                    <p
                                        className={`mt-1 flex items-center gap-1.5 text-sm font-medium tabular-nums ${available ? 'text-primary' : ''}`}
                                        aria-live="off"
                                    >
                                        {available ? (
                                            <>
                                                <Check
                                                    className="size-4 shrink-0"
                                                    aria-hidden
                                                />
                                                <span>Disponible</span>
                                            </>
                                        ) : (
                                            <>
                                                <Timer
                                                    className="size-4 shrink-0 text-primary"
                                                    aria-hidden
                                                />
                                                <span>
                                                    Prochaine prise possible
                                                    dans{' '}
                                                    {formatCountdown(
                                                        remainingMs,
                                                    )}{' '}
                                                    (à{' '}
                                                    {clock(item.available_at)})
                                                </span>
                                            </>
                                        )}
                                    </p>
                                )}
                            </div>
                            {isToday && (
                                <Button
                                    variant="outline"
                                    className="min-h-11"
                                    onClick={() =>
                                        available
                                            ? noteIntake(item)
                                            : setAsking(item)
                                    }
                                >
                                    <Plus /> Noter une prise
                                </Button>
                            )}
                        </li>
                    );
                })}
            </ul>
            <Dialog
                open={asking !== null}
                onOpenChange={(open) => !open && setAsking(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Prise pas encore autorisée</DialogTitle>
                        <DialogDescription>
                            {asking?.name} : la prochaine prise est possible à{' '}
                            {asking?.available_at
                                ? clock(asking.available_at)
                                : ''}
                            . Noter quand même cette prise ?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button
                            variant="ghost"
                            className="min-h-11"
                            onClick={() => setAsking(null)}
                        >
                            Annuler
                        </Button>
                        <Button
                            className="min-h-11"
                            onClick={() => asking && noteIntake(asking)}
                        >
                            Noter quand même
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    );
}
