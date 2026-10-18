import { router } from '@inertiajs/react';
import { Check, RotateCcw, SkipForward } from 'lucide-react';
import TreatmentDoseController from '@/actions/App/Http/Controllers/TreatmentDoseController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}
