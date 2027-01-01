import { Form } from '@inertiajs/react';
import { Moon } from 'lucide-react';
import { useState } from 'react';
import TransitSettingsController from '@/actions/App/Http/Controllers/TransitSettingsController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { NightWindow } from '@/types/transit';

export function NightSettingsDialog({ night }: { night: NightWindow }) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    className="size-11 shrink-0 sm:size-auto sm:h-8 sm:px-3 [@media(pointer:coarse)]:h-11"
                    aria-label="Heures de nuit"
                >
                    <Moon />{' '}
                    <span className="sr-only sm:not-sr-only">
                        Heures de nuit
                    </span>
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Heures de nuit</DialogTitle>
                    <DialogDescription>
                        Elles servent seulement à pré-remplir « en dormant » à
                        la saisie : modifier ces heures ne change pas
                        l’historique.
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <Form
                        {...TransitSettingsController.updateNight.form()}
                        onSuccess={() => setOpen(false)}
                        className="space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="night_starts_at">
                                            Début de nuit
                                        </Label>
                                        <Input
                                            id="night_starts_at"
                                            name="night_starts_at"
                                            type="time"
                                            required
                                            defaultValue={night.starts_at}
                                            className="tabular-nums"
                                        />
                                        <InputError
                                            message={errors.night_starts_at}
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="night_ends_at">
                                            Fin de nuit
                                        </Label>
                                        <Input
                                            id="night_ends_at"
                                            name="night_ends_at"
                                            type="time"
                                            required
                                            defaultValue={night.ends_at}
                                            className="tabular-nums"
                                        />
                                        <InputError
                                            message={errors.night_ends_at}
                                        />
                                    </div>
                                </div>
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
