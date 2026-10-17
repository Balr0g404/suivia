import { Head, router } from '@inertiajs/react';
import { CalendarRange, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import TransitInterventionController from '@/actions/App/Http/Controllers/TransitInterventionController';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { InterventionForm } from '@/components/transit/intervention-form';
import { TransitTabs } from '@/components/transit/transit-tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { longDay } from '@/lib/stats';
import { KIND_LABELS } from '@/lib/transit';
import { index } from '@/routes/transit/interventions';
import type { Intervention } from '@/types/transit';

type Props = { today: string; interventions: Intervention[] };

const STATUS_LABEL = {
    active: 'En cours',
    planned: 'Planifiée',
    ended: 'Terminée',
} as const;

export default function TransitInterventions({ today, interventions }: Props) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Intervention | null>(null);

    const create = () => {
        setEditing(null);
        setOpen(true);
    };

    return (
        <>
            <Head title="Interventions" />

            <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Suivi transit"
                    description="Interventions datées (probiotique, traitement, neurostimulation…) à comparer dans les statistiques."
                    actions={
                        <Button onClick={create}>
                            <Plus /> Nouvelle intervention
                        </Button>
                    }
                />
                <TransitTabs />

                {interventions.length === 0 ? (
                    <EmptyState
                        icon={CalendarRange}
                        title="Aucune intervention"
                        description="Ajoutez une intervention datée pour comparer vos mictions et selles avant, pendant et après."
                    />
                ) : (
                    <ul className="divide-y rounded-xl border bg-card shadow-soft">
                        {interventions.map((item) => (
                            <li key={item.id} className="space-y-2 p-4">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-heading font-bold [overflow-wrap:anywhere]">
                                        {item.name}
                                    </p>
                                    <Badge variant="outline">
                                        {KIND_LABELS[item.kind]}
                                    </Badge>
                                    <Badge
                                        variant={
                                            item.status === 'active'
                                                ? 'default'
                                                : 'outline'
                                        }
                                    >
                                        {STATUS_LABEL[item.status]}
                                    </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Du {longDay(item.starts_on)}
                                    {item.ends_on
                                        ? ` au ${longDay(item.ends_on)}`
                                        : ' — sans date de fin'}
                                </p>
                                {item.notes && (
                                    <p className="text-sm [overflow-wrap:anywhere] whitespace-pre-wrap">
                                        {item.notes}
                                    </p>
                                )}
                                <div className="flex flex-wrap gap-2">
                                    {item.status === 'active' &&
                                        item.starts_on <= today && (
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                onClick={() =>
                                                    router.post(
                                                        TransitInterventionController.end.url(
                                                            item.id,
                                                        ),
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                Terminer aujourd’hui
                                            </Button>
                                        )}
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setEditing(item);
                                            setOpen(true);
                                        }}
                                    >
                                        <Pencil /> Modifier
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        aria-label={`Supprimer ${item.name}`}
                                        onClick={() => {
                                            if (
                                                window.confirm(
                                                    `Supprimer l’intervention « ${item.name} » ?`,
                                                )
                                            ) {
                                                router.delete(
                                                    TransitInterventionController.destroy.url(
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
                )}
            </div>

            <InterventionForm
                intervention={editing}
                open={open}
                onOpenChange={setOpen}
                today={today}
            />
        </>
    );
}

TransitInterventions.layout = {
    breadcrumbs: [{ title: 'Interventions', href: index() }],
};
