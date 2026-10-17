import { Form } from '@inertiajs/react';
import WeightController from '@/actions/App/Http/Controllers/WeightController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function WeightForm({ today }: { today: string }) {
    return (
        <section
            aria-label="Nouvelle pesée"
            className="rounded-xl border bg-card p-5 shadow-soft"
        >
            <h2 className="font-heading text-lg font-bold">Nouvelle pesée</h2>
            <Form
                {...WeightController.store.form()}
                options={{ preserveScroll: true }}
                resetOnSuccess={['weight_kg']}
                className="mt-3 space-y-4"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor="weight_kg">Poids (kg)</Label>
                            <Input
                                id="weight_kg"
                                name="weight_kg"
                                type="number"
                                inputMode="decimal"
                                min={20}
                                max={400}
                                step={0.1}
                                required
                                placeholder="72,4"
                                className="tabular-nums"
                            />
                            <InputError message={errors.weight_kg} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="weight_date">Date</Label>
                            <Input
                                id="weight_date"
                                name="date"
                                type="date"
                                defaultValue={today}
                                max={today}
                                min="2000-01-01"
                                required
                                className="tabular-nums"
                            />
                            <InputError message={errors.date} />
                        </div>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="w-full"
                        >
                            Enregistrer
                        </Button>
                        <p className="text-xs text-muted-foreground">
                            Une seule pesée par jour : enregistrer une date déjà
                            utilisée remplace la valeur.
                        </p>
                    </>
                )}
            </Form>
        </section>
    );
}
