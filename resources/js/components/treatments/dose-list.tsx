import { router } from '@inertiajs/react';
import { Check, Clock, RotateCcw, SkipForward } from 'lucide-react';
import { useState } from 'react';
import TreatmentDoseController from '@/actions/App/Http/Controllers/TreatmentDoseController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Dose } from '@/types/treatments';

const post = (url: string) => router.post(url, {}, { preserveScroll: true });

function Status({ dose }: { dose: Dose }) {
    if (dose.status === 'taken') {
        return (
            <Badge variant="default">
                Pris{dose.taken_time ? ` à ${dose.taken_time}` : ''}
            </Badge>
        );
    }

    if (dose.status === 'skipped') {
        return <Badge variant="outline">Sautée</Badge>;
    }

    return dose.overdue ? (
        <Badge variant="destructive">En retard</Badge>
    ) : (
        <Badge variant="outline">À prendre</Badge>
    );
}

/** Changes the time a dose was taken at (taken a bit earlier or later than the button press). */
function TakenTime({ dose }: { dose: Dose }) {
    const [editing, setEditing] = useState(false);
    const [time, setTime] = useState(dose.taken_time ?? '');

    if (!editing) {
        return (
            <Button
                variant="ghost"
                className="min-h-11"
                onClick={() => setEditing(true)}
            >
                <Clock /> Modifier l’heure
            </Button>
        );
    }

    return (
        <div className="flex items-center gap-2">
            <Input
                type="time"
                value={time}
                aria-label={`Heure de prise de ${dose.name}`}
                className="w-32 tabular-nums"
                onChange={(event) => setTime(event.target.value)}
            />
            <Button
                className="min-h-11"
                disabled={time === ''}
                onClick={() =>
                    router.post(
                        TreatmentDoseController.take.url(dose.id),
                        {
                            taken_at: `${(dose.taken_at ?? '').slice(0, 10)}T${time}`,
                        },
                        {
                            preserveScroll: true,
                            onSuccess: () => setEditing(false),
                        },
                    )
                }
            >
                OK
            </Button>
        </div>
    );
}

export function DoseList({ doses }: { doses: Dose[] }) {
    return (
        <ul className="divide-y rounded-xl border bg-card shadow-soft">
            {doses.map((dose) => (
                <li
                    key={dose.id}
                    className="flex flex-wrap items-center gap-3 p-4"
                >
                    <p className="w-14 shrink-0 font-heading font-bold tabular-nums">
                        {dose.time}
                    </p>
                    <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-medium [overflow-wrap:anywhere]">
                            {dose.name}
                            {dose.dose && (
                                <span className="font-normal text-muted-foreground">
                                    {' '}
                                    · {dose.dose}
                                </span>
                            )}
                        </p>
                        <Status dose={dose} />
                    </div>
                    <div className="flex w-full gap-2 sm:w-auto">
                        {dose.status === 'pending' ? (
                            <>
                                <Button
                                    className="min-h-11 flex-1 sm:flex-none"
                                    onClick={() =>
                                        post(
                                            TreatmentDoseController.take.url(
                                                dose.id,
                                            ),
                                        )
                                    }
                                >
                                    <Check /> Pris
                                </Button>
                                <Button
                                    variant="outline"
                                    className="min-h-11 flex-1 sm:flex-none"
                                    onClick={() =>
                                        post(
                                            TreatmentDoseController.skip.url(
                                                dose.id,
                                            ),
                                        )
                                    }
                                >
                                    <SkipForward /> Sauter
                                </Button>
                            </>
                        ) : (
                            <>
                                {dose.status === 'taken' && (
                                    <TakenTime dose={dose} />
                                )}
                                <Button
                                    variant="ghost"
                                    className="min-h-11"
                                    onClick={() =>
                                        post(
                                            TreatmentDoseController.reset.url(
                                                dose.id,
                                            ),
                                        )
                                    }
                                >
                                    <RotateCcw /> Remettre en attente
                                </Button>
                            </>
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}
