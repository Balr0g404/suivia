import { useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import TreatmentDoseController from '@/actions/App/Http/Controllers/TreatmentDoseController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Notes a one-off intake (painkiller, anti-inflammatory, anxiolytic…) that belongs to no treatment plan. */
export function OneOffIntake({ date, today }: { date: string; today: string }) {
    const isToday = date === today;
    const [open, setOpen] = useState(false);
    const form = useForm({ name: '', dose: '', time: '' });

    if (!open) {
        return (
            <Button
                variant="outline"
                className="min-h-11"
                onClick={() => setOpen(true)}
            >
                <Plus /> Prise ponctuelle
            </Button>
        );
    }

    return (
        <form
            className="space-y-3 rounded-xl border bg-card p-4 shadow-soft"
            onSubmit={(event) => {
                event.preventDefault();
                form.transform((data) => ({
                    name: data.name,
                    dose: data.dose || null,
                    taken_at: data.time ? `${date}T${data.time}` : null,
                }));
                form.post(TreatmentDoseController.oneOff.url(), {
                    preserveScroll: true,
                    onSuccess: () => {
                        form.reset();
                        setOpen(false);
                    },
                });
            }}
        >
            <div className="grid gap-2">
                <Label htmlFor="one-off-name">Médicament</Label>
                <Input
                    id="one-off-name"
                    value={form.data.name}
                    maxLength={120}
                    placeholder="Doliprane, ibuprofène, Xanax…"
                    required
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                />
                <InputError message={form.errors.name} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-2">
                    <Label htmlFor="one-off-dose">Dose (facultatif)</Label>
                    <Input
                        id="one-off-dose"
                        value={form.data.dose}
                        maxLength={120}
                        placeholder="1 g"
                        onChange={(event) =>
                            form.setData('dose', event.target.value)
                        }
                    />
                    <InputError message={form.errors.dose} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="one-off-time">
                        {isToday ? 'Heure (par défaut : maintenant)' : 'Heure'}
                    </Label>
                    <Input
                        id="one-off-time"
                        type="time"
                        required={!isToday}
                        value={form.data.time}
                        className="tabular-nums"
                        onChange={(event) =>
                            form.setData('time', event.target.value)
                        }
                    />
                    <InputError
                        message={
                            (form.errors as Record<string, string | undefined>)
                                .taken_at
                        }
                    />
                </div>
            </div>
            <div className="flex gap-2">
                <Button
                    type="submit"
                    className="min-h-11"
                    disabled={form.processing}
                >
                    Enregistrer la prise
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11"
                    onClick={() => setOpen(false)}
                >
                    Annuler
                </Button>
            </div>
        </form>
    );
}
