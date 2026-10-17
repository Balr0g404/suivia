import { useForm } from '@inertiajs/react';
import BudgetController from '@/actions/App/Http/Controllers/BudgetController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type NutrientGoalRow = {
    nutrient: string;
    label: string;
    default_type: 'max' | 'min' | 'target';
    goal: { type: 'max' | 'min' | 'target'; amount_g: number } | null;
};

type FormData = {
    goals: Record<string, { type: string; amount_g: string }>;
};

const TYPES = [
    ['max', 'Plafond'],
    ['min', 'Minimum'],
    ['target', 'Cible'],
] as const;

export function NutrientGoalsForm({ rows }: { rows: NutrientGoalRow[] }) {
    const form = useForm<FormData>({
        goals: Object.fromEntries(
            rows.map((row) => [
                row.nutrient,
                {
                    type: row.goal?.type ?? row.default_type,
                    amount_g: row.goal ? String(row.goal.amount_g) : '',
                },
            ]),
        ),
    });

    const set = (nutrient: string, field: 'type' | 'amount_g', value: string) =>
        form.setData('goals', {
            ...form.data.goals,
            [nutrient]: { ...form.data.goals[nutrient], [field]: value },
        });

    const errors = form.errors as Record<string, string | undefined>;

    return (
        <section aria-label="Objectifs nutritionnels">
            <h2 className="mb-1 px-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Objectifs nutritionnels
            </h2>
            <p className="mb-3 px-1 text-sm text-muted-foreground">
                Facultatifs, en grammes par jour. Laissez vide pour ne pas
                suivre un nutriment.
            </p>
            <form
                className="space-y-3 rounded-xl border bg-card p-4 shadow-soft"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.put(BudgetController.updateGoals.url(), {
                        preserveScroll: true,
                    });
                }}
            >
                {rows.map((row) => (
                    <div
                        key={row.nutrient}
                        className="grid grid-cols-[1fr_7rem_6.5rem] items-end gap-2"
                    >
                        <Label
                            htmlFor={`goal-${row.nutrient}`}
                            className="self-center"
                        >
                            {row.label}
                        </Label>
                        <Input
                            id={`goal-${row.nutrient}`}
                            type="number"
                            inputMode="decimal"
                            step="0.1"
                            min="0"
                            max="2000"
                            placeholder="g / jour"
                            value={form.data.goals[row.nutrient].amount_g}
                            onChange={(event) =>
                                set(
                                    row.nutrient,
                                    'amount_g',
                                    event.target.value,
                                )
                            }
                        />
                        <select
                            aria-label={`Type d’objectif pour ${row.label}`}
                            className="h-9 rounded-md border bg-background px-2 text-sm [@media(pointer:coarse)]:h-11"
                            value={form.data.goals[row.nutrient].type}
                            onChange={(event) =>
                                set(row.nutrient, 'type', event.target.value)
                            }
                        >
                            {TYPES.map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        <div className="col-span-3">
                            <InputError
                                message={
                                    errors[`goals.${row.nutrient}.amount_g`] ??
                                    errors[`goals.${row.nutrient}.type`]
                                }
                            />
                        </div>
                    </div>
                ))}
                <Button
                    type="submit"
                    disabled={form.processing}
                    className="min-h-11 w-full"
                >
                    Enregistrer les objectifs
                </Button>
            </form>
        </section>
    );
}
