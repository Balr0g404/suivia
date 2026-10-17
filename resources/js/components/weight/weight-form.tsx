import { Form } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import WeightController from '@/actions/App/Http/Controllers/WeightController';
import { DayPickerNav } from '@/components/day-picker-nav';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function WeightForm({ today }: { today: string }) {
    const [date, setDate] = useState(today);
    return (
        <section
            aria-label="Nouvelle pesée"
            className="rounded-lg border bg-card p-4 md:p-5"
        >
            <Form
                {...WeightController.store.form()}
                options={{ preserveScroll: true }}
                resetOnSuccess={['weight_kg']}
            >
                {({ processing, errors }) => (
                    <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] items-end gap-x-3 gap-y-3 min-[1050px]:grid-cols-[minmax(0,1fr)_8rem_auto_auto] min-[1050px]:gap-x-5">
                        <h2 className="col-span-2 row-start-1 flex items-center gap-2 self-center text-sm font-semibold min-[1050px]:col-span-1">
                            <Plus className="size-4 text-muted-foreground" />
                            Noter une pesée
                        </h2>
                        <div className="col-start-1 row-start-3 grid min-w-0 gap-1.5 min-[1050px]:col-start-2 min-[1050px]:row-start-1">
                            <Label
                                htmlFor="weight_kg"
                                className="text-xs font-normal text-muted-foreground"
                            >
                                Poids en kg
                            </Label>
                            <Input
                                id="weight_kg"
                                name="weight_kg"
                                type="number"
                                inputMode="decimal"
                                min={20}
                                max={400}
                                step={0.1}
                                required
                                placeholder="Ex. : 78,4"
                                aria-invalid={!!errors.weight_kg}
                                aria-describedby={
                                    errors.weight_kg
                                        ? 'weight-error'
                                        : undefined
                                }
                                className="h-[38px] min-w-0 tabular-nums [@media(pointer:coarse)]:h-11"
                            />
                        </div>
                        <div className="col-span-2 row-start-2 grid gap-1.5 min-[1050px]:col-span-1 min-[1050px]:col-start-3 min-[1050px]:row-start-1">
                            <Label
                                id="weight-date-label"
                                htmlFor="weight_date"
                                className="text-xs font-normal text-muted-foreground"
                            >
                                Date de la pesée
                            </Label>
                            <input type="hidden" name="date" value={date} />
                            <DayPickerNav
                                id="weight_date"
                                labelledBy="weight-date-label"
                                describedBy={
                                    errors.date
                                        ? 'weight-date-error'
                                        : undefined
                                }
                                invalid={!!errors.date}
                                value={date}
                                today={today}
                                min="2000-01-01"
                                max={today}
                                onChange={setDate}
                                disabled={processing}
                            />
                        </div>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="col-start-2 row-start-3 h-[38px] w-full text-xs min-[1050px]:col-start-4 min-[1050px]:row-start-1 [@media(pointer:coarse)]:h-11"
                        >
                            Enregistrer
                        </Button>
                        {(errors.weight_kg || errors.date) && (
                            <div className="col-span-full row-start-4 min-[1050px]:row-start-2">
                                <InputError
                                    id="weight-error"
                                    message={errors.weight_kg}
                                />
                                <InputError
                                    id="weight-date-error"
                                    message={errors.date}
                                />
                            </div>
                        )}
                        <p className="col-span-full row-start-5 text-xs text-muted-foreground min-[1050px]:row-start-3">
                            Une seule pesée par jour : enregistrer une date déjà
                            utilisée remplace la valeur.
                        </p>
                    </div>
                )}
            </Form>
        </section>
    );
}
