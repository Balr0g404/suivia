import { Form, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import TreatmentSlotController from '@/actions/App/Http/Controllers/TreatmentSlotController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Slot } from '@/types/treatments';

/** Adds or renames a slot of the day (name and default time). */
function SlotDialog({
    slot,
    open,
    onOpenChange,
}: {
    slot: Slot | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const action = slot
        ? TreatmentSlotController.update.form(slot.id)
        : TreatmentSlotController.store.form();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {slot ? 'Modifier le créneau' : 'Nouveau créneau'}
                    </DialogTitle>
                    <DialogDescription>
                        Un moment de la journée qui regroupe vos prises.
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <Form
                        key={slot?.id ?? 'new'}
                        {...action}
                        onSuccess={() => onOpenChange(false)}
                        className="space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="slot-name">Nom</Label>
                                    <Input
                                        id="slot-name"
                                        name="name"
                                        required
                                        maxLength={40}
                                        defaultValue={slot?.name ?? ''}
                                        placeholder="Avant le repas"
                                    />
                                    <InputError message={errors.name} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="slot-time">
                                        Heure par défaut
                                    </Label>
                                    <Input
                                        id="slot-time"
                                        name="time"
                                        type="time"
                                        required
                                        defaultValue={slot?.time ?? '12:00'}
                                        className="w-40 tabular-nums"
                                    />
                                    <InputError message={errors.time} />
                                </div>
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="min-h-11 w-full"
                                >
                                    Enregistrer
                                </Button>
                            </>
                        )}
                    </Form>
                )}
            </DialogContent>
        </Dialog>
    );
}

/** The slots of the day (Matin, Midi, Soir, Coucher and the person's own): rename, add, remove. */
export function SlotManager({ slots }: { slots: Slot[] }) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Slot | null>(null);
    const [removing, setRemoving] = useState<Slot | null>(null);

    return (
        <section className="space-y-2" aria-labelledby="slots-title">
            <div className="flex items-center justify-between gap-2">
                <div>
                    <h2 id="slots-title" className="text-lg font-bold">
                        Créneaux
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Les moments de la journée qui regroupent vos prises.
                    </p>
                </div>
                <Button
                    variant="outline"
                    className="min-h-11"
                    onClick={() => {
                        setEditing(null);
                        setOpen(true);
                    }}
                >
                    <Plus /> Ajouter
                </Button>
            </div>
            {slots.length === 0 ? (
                <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground shadow-soft">
                    Aucun créneau : vos prises sont regroupées sous « Autres ».
                </p>
            ) : (
                <ul className="divide-y rounded-xl border bg-card shadow-soft">
                    {slots.map((slot) => (
                        <li
                            key={slot.id}
                            className="flex items-center gap-2 p-2 pl-4"
                        >
                            <p className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">
                                {slot.name}
                            </p>
                            <span className="text-sm text-muted-foreground tabular-nums">
                                {slot.time}
                            </span>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-11"
                                aria-label={`Modifier le créneau ${slot.name}`}
                                onClick={() => {
                                    setEditing(slot);
                                    setOpen(true);
                                }}
                            >
                                <Pencil />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-11"
                                aria-label={`Supprimer le créneau ${slot.name}`}
                                onClick={() => setRemoving(slot)}
                            >
                                <Trash2 />
                            </Button>
                        </li>
                    ))}
                </ul>
            )}

            <SlotDialog slot={editing} open={open} onOpenChange={setOpen} />

            <Dialog
                open={removing !== null}
                onOpenChange={(next) => !next && setRemoving(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Supprimer ce créneau ?</DialogTitle>
                        <DialogDescription>
                            Le créneau « {removing?.name} » disparaît. Vos
                            prises ne sont pas supprimées : elles passent sous «
                            Autres ».
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button
                            variant="ghost"
                            className="min-h-11"
                            onClick={() => setRemoving(null)}
                        >
                            Annuler
                        </Button>
                        <Button
                            className="min-h-11"
                            onClick={() =>
                                removing &&
                                router.delete(
                                    TreatmentSlotController.destroy.url(
                                        removing.id,
                                    ),
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => setRemoving(null),
                                    },
                                )
                            }
                        >
                            Supprimer
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    );
}
