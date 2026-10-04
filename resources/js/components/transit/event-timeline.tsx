import { router } from '@inertiajs/react';
import { Droplets, Moon, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import TransitEventController from '@/actions/App/Http/Controllers/TransitEventController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { BRISTOL_LABELS, URGENCY_LABELS } from '@/lib/transit';
import type { TransitEvent } from '@/types/transit';

type Props = {
    events: TransitEvent[];
    onEdit: (event: TransitEvent) => void;
};

function Badges({ event }: { event: TransitEvent }) {
    if (event.type === 'void') {
        return (
            <>
                {(event.urgency_level ?? 0) > 0 && (
                    <Badge variant="outline">
                        Urgence : {URGENCY_LABELS[event.urgency_level ?? 0]}
                    </Badge>
                )}
                {event.leak && <Badge variant="destructive">Fuite</Badge>}
            </>
        );
    }

    return (
        <>
            <Badge variant="outline">
                Bristol {event.bristol} · {BRISTOL_LABELS[event.bristol ?? 4]}
            </Badge>
            {event.stool_urgent && <Badge variant="outline">Urgence</Badge>}
            {event.straining_or_pain && (
                <Badge variant="outline">Douleur / effort</Badge>
            )}
            {event.blood && <Badge variant="destructive">Sang</Badge>}
        </>
    );
}

export function EventTimeline({ events, onEdit }: Props) {
    if (events.length === 0) {
        return (
            <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                Rien de noté pour ce jour. Utilisez « + Miction » ou « + Selle
                ».
            </p>
        );
    }

    return (
        <ul className="divide-y rounded-lg border">
            {events.map((event) => (
                <li key={event.id} className="flex items-start gap-3 p-3">
                    <p className="w-12 shrink-0 pt-1 font-medium tabular-nums">
                        {event.time}
                    </p>
                    <div className="min-w-0 flex-1 space-y-1">
                        <p className="flex items-center gap-2 font-medium">
                            {event.type === 'void' ? (
                                <>
                                    <Droplets className="size-4" /> Miction
                                </>
                            ) : (
                                <>
                                    <span aria-hidden>💩</span> Selle
                                </>
                            )}
                        </p>
                        <div className="flex flex-wrap gap-1">
                            <Badges event={event} />
                        </div>
                        {event.comment && (
                            <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">
                                {event.comment}
                            </p>
                        )}
                    </div>
                    {event.type === 'void' && (
                        <Button
                            variant={event.asleep ? 'secondary' : 'ghost'}
                            size="icon"
                            aria-pressed={event.asleep === true}
                            aria-label={
                                event.asleep
                                    ? 'En dormant : oui (toucher pour changer)'
                                    : 'En dormant : non (toucher pour changer)'
                            }
                            onClick={() =>
                                router.patch(
                                    TransitEventController.toggleAsleep.url(
                                        event.id,
                                    ),
                                    {},
                                    { preserveScroll: true },
                                )
                            }
                        >
                            <Moon
                                className={
                                    event.asleep ? 'fill-current' : 'opacity-40'
                                }
                            />
                        </Button>
                    )}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Actions pour l’événement de ${event.time}`}
                            >
                                <MoreVertical />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => onEdit(event)}>
                                <Pencil /> Modifier
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => {
                                    if (
                                        window.confirm(
                                            `Supprimer l’événement de ${event.time} ?`,
                                        )
                                    ) {
                                        router.delete(
                                            TransitEventController.destroy.url(
                                                event.id,
                                            ),
                                            { preserveScroll: true },
                                        );
                                    }
                                }}
                            >
                                <Trash2 /> Supprimer
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </li>
            ))}
        </ul>
    );
}
