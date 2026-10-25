import { router } from '@inertiajs/react';
import { Pause, Pencil, Play, Trash2 } from 'lucide-react';
import TreatmentController from '@/actions/App/Http/Controllers/TreatmentController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { longDay } from '@/lib/stats';
import { formatInterval, treatmentSummary } from '@/lib/treatments';
import type { Treatment } from '@/types/treatments';

const STATUS_LABEL = {
    active: 'En cours',
    paused: 'En pause',
    planned: 'Planifié',
    ended: 'Terminé',
} as const;

type Props = {
    treatments: Treatment[];
    onEdit: (treatment: Treatment) => void;
};

export function TreatmentList({ treatments, onEdit }: Props) {
    return (
        <ul className="divide-y rounded-xl border bg-card shadow-soft">
            {treatments.map((item) => (
                <li key={item.id} className="space-y-2 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="font-heading font-bold [overflow-wrap:anywhere]">
                            {item.name}
                            {item.dose && (
                                <span className="font-normal text-muted-foreground">
                                    {' '}
                                    · {item.dose}
                                </span>
                            )}
                        </p>
                        <Badge
                            variant={
                                item.status === 'active' ? 'default' : 'outline'
                            }
                        >
                            {STATUS_LABEL[item.status]}
                        </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {treatmentSummary(item)}
                        {item.ends_on
                            ? ` · jusqu’au ${longDay(item.ends_on)}`
                            : ''}
                    </p>
                    {item.schedule !== 'as_needed' && (
                        <p className="text-sm text-muted-foreground">
                            {item.remind
                                ? item.reminder_delay_minutes > 0
                                    ? `Rappel ${item.reminder_delay_minutes} min après l’heure prévue`
                                    : 'Rappel à l’heure prévue'
                                : 'Sans rappel'}
                        </p>
                    )}
                    {item.schedule === 'as_needed' &&
                        item.min_interval_minutes !== null && (
                            <p className="text-sm text-muted-foreground">
                                Délai minimum entre deux prises :{' '}
                                {formatInterval(item.min_interval_minutes)}
                                {item.remind
                                    ? ' · prévenu à la fin du délai'
                                    : ''}
                            </p>
                        )}
                    {item.notes && (
                        <p className="text-sm [overflow-wrap:anywhere] whitespace-pre-wrap">
                            {item.notes}
                        </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onEdit(item)}
                        >
                            <Pencil /> Modifier
                        </Button>
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                                router.post(
                                    TreatmentController.pause.url(item.id),
                                    {},
                                    { preserveScroll: true },
                                )
                            }
                        >
                            {item.paused ? (
                                <>
                                    <Play /> Reprendre
                                </>
                            ) : (
                                <>
                                    <Pause /> Mettre en pause
                                </>
                            )}
                        </Button>
                        {(item.status === 'active' ||
                            item.status === 'paused') && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            `Terminer le traitement « ${item.name} » aujourd’hui ?`,
                                        )
                                    ) {
                                        router.post(
                                            TreatmentController.end.url(
                                                item.id,
                                            ),
                                            {},
                                            { preserveScroll: true },
                                        );
                                    }
                                }}
                            >
                                Terminer
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Supprimer ${item.name}`}
                            onClick={() => {
                                if (
                                    window.confirm(
                                        `Supprimer « ${item.name} » ? Il disparaît de la liste et n’y aura plus de rappel ; les prises déjà notées restent dans l’historique.`,
                                    )
                                ) {
                                    router.delete(
                                        TreatmentController.destroy.url(
                                            item.id,
                                        ),
                                        { preserveScroll: true },
                                    );
                                }
                            }}
                        >
                            <Trash2 /> Supprimer
                        </Button>
                    </div>
                </li>
            ))}
        </ul>
    );
}
