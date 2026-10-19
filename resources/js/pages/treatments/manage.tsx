import { Head } from '@inertiajs/react';
import { Pill, Plus } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { TreatmentForm } from '@/components/treatments/treatment-form';
import { TreatmentList } from '@/components/treatments/treatment-list';
import { TreatmentTabs } from '@/components/treatments/treatment-tabs';
import { Button } from '@/components/ui/button';
import { manage } from '@/routes/treatments';
import type { Treatment } from '@/types/treatments';

type Props = { today: string; treatments: Treatment[] };

export default function TreatmentsManage({ today, treatments }: Props) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Treatment | null>(null);

    return (
        <>
            <Head title="Traitements" />

            <div className="mx-auto w-full max-w-4xl space-y-4 p-4 md:space-y-6 md:p-6">
                <PageHeader
                    title="Traitements"
                    description="Ce que vous prenez, avec la posologie et les rappels."
                    actions={
                        <Button
                            className="min-h-11"
                            onClick={() => {
                                setEditing(null);
                                setOpen(true);
                            }}
                        >
                            <Plus /> Nouveau traitement
                        </Button>
                    }
                />
                <TreatmentTabs />

                {treatments.length === 0 ? (
                    <EmptyState
                        icon={Pill}
                        title="Aucun traitement"
                        description="Ajoutez un traitement avec sa dose et ses heures de prise pour être rappelé."
                    />
                ) : (
                    <TreatmentList
                        treatments={treatments}
                        onEdit={(treatment) => {
                            setEditing(treatment);
                            setOpen(true);
                        }}
                    />
                )}
            </div>

            <TreatmentForm
                treatment={editing}
                open={open}
                onOpenChange={setOpen}
                today={today}
            />
        </>
    );
}

TreatmentsManage.layout = {
    breadcrumbs: [{ title: 'Traitements', href: manage() }],
};
