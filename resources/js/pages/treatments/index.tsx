import { Head, router } from '@inertiajs/react';
import { Pill, Plus } from 'lucide-react';
import { useState } from 'react';
import { DateNav } from '@/components/journal/date-nav';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { OneOffIntake } from '@/components/treatments/one-off-intake';
import { DueNow } from '@/components/treatments/due-now';
import { SlotGrid } from '@/components/treatments/slot-grid';
import { TreatmentTabs } from '@/components/treatments/treatment-tabs';
import TreatmentDoseController from '@/actions/App/Http/Controllers/TreatmentDoseController';
import { Button } from '@/components/ui/button';
import { manage, show } from '@/routes/treatments';
import { defaultCompartment, groupBySlot } from '@/lib/pillbox';
import type { AsNeeded, Dose, DoseSummary, Slot } from '@/types/treatments';

type Props = {
    date: string;
    prevDate: string;
    nextDate: string;
    today: string;
    slots: Slot[];
    doses: Dose[];
    summary: DoseSummary;
    asNeeded: AsNeeded[];
};

export default function TreatmentsIndex({
    date,
    prevDate,
    nextDate,
    today,
    slots,
    doses,
    summary,
    asNeeded,
}: Props) {
    const compartments = groupBySlot(doses, slots);
    const [openKey, setOpenKey] = useState<string | null>(() =>
        defaultCompartment(compartments),
    );

    const noteIntake = (treatment: AsNeeded) =>
        router.post(
            TreatmentDoseController.store.url(treatment.id),
            {},
            { preserveScroll: true },
        );

    return (
        <>
            <Head title="Traitements" />

            <div className="mx-auto w-full max-w-4xl space-y-4 p-4 md:space-y-6 md:p-6">
                <PageHeader
                    title="Traitements"
                    description="Ce que vous devez prendre aujourd’hui."
                />
                <TreatmentTabs />
                <DateNav
                    date={date}
                    prevDate={prevDate}
                    nextDate={nextDate}
                    today={today}
                    hrefFor={show}
                />

                {doses.length > 0 && (
                    <dl className="grid grid-cols-3 gap-3">
                        <StatCard
                            icon={Pill}
                            label="Prises faites"
                            value={`${summary.taken} / ${summary.expected}`}
                        />
                        <StatCard
                            icon={Pill}
                            label="À prendre"
                            value={String(summary.pending)}
                        />
                        <StatCard
                            icon={Pill}
                            label="Sautées"
                            value={String(summary.skipped)}
                        />
                    </dl>
                )}

                {date <= today && <OneOffIntake date={date} today={today} />}

                {doses.length === 0 && asNeeded.length === 0 ? (
                    <EmptyState
                        icon={Pill}
                        title="Aucune prise prévue ce jour"
                        description="Ajoutez un traitement dans « Mes traitements » pour voir ici ce qu’il faut prendre."
                        action={
                            <Button
                                className="min-h-11"
                                onClick={() => router.visit(manage())}
                            >
                                <Plus /> Ajouter un traitement
                            </Button>
                        }
                    />
                ) : (
                    <>
                        {doses.length > 0 && (
                            <>
                                {date === today && (
                                    <DueNow doses={doses} slots={slots} />
                                )}
                                <SlotGrid
                                    compartments={compartments}
                                    openKey={openKey}
                                    onOpen={setOpenKey}
                                />
                            </>
                        )}
                        {asNeeded.length > 0 && (
                            <section className="space-y-2">
                                <h2 className="text-lg font-bold">
                                    À la demande
                                </h2>
                                <ul className="divide-y rounded-xl border bg-card shadow-soft">
                                    {asNeeded.map((item) => (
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
                                            </div>
                                            {date === today && (
                                                <Button
                                                    variant="outline"
                                                    className="min-h-11"
                                                    onClick={() =>
                                                        noteIntake(item)
                                                    }
                                                >
                                                    <Plus /> Noter une prise
                                                </Button>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                    </>
                )}
            </div>
        </>
    );
}

TreatmentsIndex.layout = {
    breadcrumbs: [{ title: 'Traitements', href: show() }],
};
