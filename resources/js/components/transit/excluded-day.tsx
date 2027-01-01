import { Form } from '@inertiajs/react';
import { CalendarOff } from 'lucide-react';
import { useState } from 'react';
import TransitExcludedDayController from '@/actions/App/Http/Controllers/TransitExcludedDayController';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

export function ExcludeDayDialog({ date }: { date: string }) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    className="size-11 shrink-0 sm:size-auto sm:h-8 sm:px-3 [@media(pointer:coarse)]:h-11"
                    aria-label="Exclure des statistiques"
                    data-test="exclude-day"
                >
                    <CalendarOff />{' '}
                    <span className="sr-only sm:not-sr-only">
                        Exclure des statistiques
                    </span>
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        Exclure cette journée des statistiques ?
                    </DialogTitle>
                    <DialogDescription>
                        Vos notes sont conservées. Les mictions notées
                        « en dormant » après minuit comptent pour la nuit
                        commencée la veille : celles de la nuit suivante seront
                        donc exclues aussi.
                    </DialogDescription>
                </DialogHeader>
                <Form
                    {...TransitExcludedDayController.store.form(date)}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                >
                    {({ processing }) => (
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="min-h-11"
                                >
                                    Annuler
                                </Button>
                            </DialogClose>
                            <Button
                                type="submit"
                                disabled={processing}
                                className="min-h-11"
                            >
                                Exclure la journée
                            </Button>
                        </DialogFooter>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

export function ExcludedDayNotice({ date }: { date: string }) {
    return (
        <Form
            {...TransitExcludedDayController.destroy.form(date)}
            options={{ preserveScroll: true }}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border bg-muted px-4 py-2 text-sm"
            data-test="excluded-day"
        >
            {({ processing }) => (
                <>
                    <p className="flex items-center gap-2">
                        <CalendarOff className="size-4 shrink-0" aria-hidden />
                        Journée exclue des statistiques.
                    </p>
                    <Button
                        type="submit"
                        variant="outline"
                        disabled={processing}
                        className="min-h-11"
                    >
                        Réintégrer
                    </Button>
                </>
            )}
        </Form>
    );
}
