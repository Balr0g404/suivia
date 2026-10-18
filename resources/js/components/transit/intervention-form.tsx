import { Form } from '@inertiajs/react';
import { useState } from 'react';
import TransitInterventionController from '@/actions/App/Http/Controllers/TransitInterventionController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { KIND_OPTIONS } from '@/lib/transit';
import type { Intervention, InterventionKind } from '@/types/transit';

type Props = {
    intervention: Intervention | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    today: string;
};

function Fields({
    intervention,
    today,
    errors,
}: {
    intervention: Intervention | null;
    today: string;
    errors: Record<string, string>;
}) {
    const [kind, setKind] = useState<InterventionKind>(
        intervention?.kind ?? 'probiotic',
    );

    return (
        <>
            <div className="grid gap-2">
                <Label htmlFor="intervention-name">Nom</Label>
                <Input
                    id="intervention-name"
                    name="name"
                    required
                    maxLength={120}
                    defaultValue={intervention?.name ?? ''}
                    placeholder="Probiotique du matin"
                />
                <InputError message={errors.name} />
            </div>
            <div className="grid gap-2">
                <Label>Type</Label>
                <ToggleGroup
                    type="single"
                    variant="outline"
                    value={kind}
                    aria-label="Type d’intervention"
                    className="grid grid-cols-2 gap-2"
                    onValueChange={(value) =>
                        value && setKind(value as InterventionKind)
                    }
                >
                    {KIND_OPTIONS.map(([value, label]) => (
                        <ToggleGroupItem
                            key={value}
                            value={value}
                            className="rounded-md border first:rounded-md last:rounded-md data-[variant=outline]:border-l"
                        >
                            {label}
                        </ToggleGroupItem>
                    ))}
                </ToggleGroup>
                <input type="hidden" name="kind" value={kind} />
                <InputError message={errors.kind} />
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                    <Label htmlFor="intervention-start">Début</Label>
                    <Input
                        id="intervention-start"
                        name="starts_on"
                        type="date"
                        required
                        defaultValue={intervention?.starts_on ?? today}
                        className="tabular-nums"
                    />
                    <InputError message={errors.starts_on} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="intervention-end">Fin (facultative)</Label>
                    <Input
                        id="intervention-end"
                        name="ends_on"
                        type="date"
                        defaultValue={intervention?.ends_on ?? ''}
                        className="tabular-nums"
                    />
                    <InputError message={errors.ends_on} />
                </div>
            </div>
            <div className="grid gap-2">
                <Label htmlFor="intervention-notes">Notes</Label>
                <Textarea
                    id="intervention-notes"
                    name="notes"
                    maxLength={1000}
                    defaultValue={intervention?.notes ?? ''}
                    rows={3}
                />
                <InputError message={errors.notes} />
            </div>
        </>
    );
}

export function InterventionForm({
    intervention,
    open,
    onOpenChange,
    today,
}: Props) {
    const action = intervention
        ? TransitInterventionController.update.form(intervention.id)
        : TransitInterventionController.store.form();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {intervention
                            ? 'Modifier l’intervention'
                            : 'Nouvelle intervention'}
                    </DialogTitle>
                    <DialogDescription>
                        Une période datée pour comparer vos statistiques avant,
                        pendant et après.
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <Form
                        key={intervention?.id ?? 'new'}
                        {...action}
                        onSuccess={() => onOpenChange(false)}
                        className="space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <Fields
                                    intervention={intervention}
                                    today={today}
                                    errors={errors}
                                />
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full"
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
