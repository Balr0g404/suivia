import { useForm } from '@inertiajs/react';
import FoodEntryController from '@/actions/App/Http/Controllers/FoodEntryController';
import InputError from '@/components/input-error';
import { EmotionPicker } from '@/components/journal/emotion-picker';
import { MealPicker } from '@/components/journal/meal-picker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EMOTION_COMMENT_MAX } from '@/lib/emotions';
import type { Emotion } from '@/lib/emotions';
import { useModules } from '@/lib/modules';
import { suggestMeal, parisTime } from '@/lib/meals';
import type { Meal } from '@/lib/meals';
import { amount, formatNumber } from '@/lib/nutrition';
import type { Entry, FoodItem } from '@/types/journal';

type Props = {
    /** The food being eaten; null only for an old entry that has no food yet. */
    food: FoodItem | null;
    date: string;
    entry?: Entry | null;
    onChangeFood: () => void;
    onDone: () => void;
};

type FormData = {
    food_id: number | null;
    quantity_g: string;
    meal: Meal;
    emotion: Emotion | null;
    emotion_comment: string;
    eaten_at: string;
    date: string;
};

export function EntryDetailsForm({
    food,
    date,
    entry,
    onChangeFood,
    onDone,
}: Props) {
    const { has } = useModules();
    const form = useForm<FormData>(() => {
        // New entries start at the moment the form opens (Europe/Paris clock).
        const now = parisTime();
        const time = entry ? (entry.eaten_at ?? '') : now;

        return {
            food_id: food?.id ?? null,
            quantity_g: entry ? String(entry.quantity_g) : '',
            meal: entry ? entry.meal : suggestMeal(now),
            emotion: entry?.emotion ?? null,
            emotion_comment: entry?.emotion_comment ?? '',
            eaten_at: time,
            date,
        };
    });

    const attached = food !== null || (entry?.food_id ?? null) !== null;
    const name = food?.name ?? entry?.name ?? '';
    const brand = food?.brand ?? entry?.brand ?? null;
    const per100g = food?.kcal_per_100g ?? entry?.kcal_per_100g ?? null;
    const quantity = parseFloat(form.data.quantity_g);
    const live =
        per100g !== null && Number.isFinite(quantity)
            ? amount(quantity, per100g)
            : null;

    const submit = () => {
        const options = { preserveScroll: true, onSuccess: onDone };

        if (entry) {
            form.put(FoodEntryController.update.url(entry.id), options);
        } else {
            form.post(FoodEntryController.store.url(), options);
        }
    };

    return (
        <form
            className="space-y-4"
            onSubmit={(event) => {
                event.preventDefault();
                submit();
            }}
        >
            <div className="flex items-start justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                    <p className="font-medium [overflow-wrap:anywhere]">
                        {name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {brand && <>{brand} · </>}
                        {per100g !== null &&
                            `${formatNumber(per100g, 1)} kcal / 100 g`}
                    </p>
                    {!attached && (
                        <p className="mt-1 text-xs text-muted-foreground">
                            Entrée sans aliment : ses valeurs d’origine sont
                            conservées.
                        </p>
                    )}
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onChangeFood}
                >
                    {attached ? 'Changer' : 'Rattacher à un aliment'}
                </Button>
            </div>
            <InputError message={form.errors.food_id} />

            <div className="grid gap-2">
                <Label htmlFor="quantity_g">Quantité (g)</Label>
                <Input
                    id="quantity_g"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    required
                    autoFocus={!entry}
                    value={form.data.quantity_g}
                    onChange={(event) =>
                        form.setData('quantity_g', event.target.value)
                    }
                />
                <InputError message={form.errors.quantity_g} />
            </div>

            <p
                aria-live="polite"
                className="rounded-md bg-muted p-3 text-center text-lg font-semibold tabular-nums"
            >
                {live === null ? '—' : `${formatNumber(live, 1)} kcal`}
            </p>

            <div className="grid gap-2">
                <Label>Repas</Label>
                <MealPicker
                    value={form.data.meal}
                    onChange={(meal) => form.setData('meal', meal)}
                />
                <InputError message={form.errors.meal} />
            </div>

            {has('emotions') && (
                <div className="grid gap-2">
                    <Label>Émotion (facultatif)</Label>
                    <EmotionPicker
                        value={form.data.emotion}
                        onChange={(emotion) => form.setData('emotion', emotion)}
                    />
                    <InputError message={form.errors.emotion} />
                    {form.data.emotion && (
                        <div className="grid gap-1">
                            <Label
                                htmlFor="emotion_comment"
                                className="sr-only"
                            >
                                Commentaire sur l’émotion
                            </Label>
                            <Textarea
                                id="emotion_comment"
                                rows={2}
                                maxLength={EMOTION_COMMENT_MAX}
                                placeholder="Un commentaire sur cette émotion (facultatif)"
                                value={form.data.emotion_comment}
                                onChange={(event) =>
                                    form.setData(
                                        'emotion_comment',
                                        event.target.value,
                                    )
                                }
                            />
                            <p className="text-right text-xs text-muted-foreground tabular-nums">
                                {form.data.emotion_comment.length} /{' '}
                                {EMOTION_COMMENT_MAX}
                            </p>
                            <InputError message={form.errors.emotion_comment} />
                        </div>
                    )}
                </div>
            )}

            <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                    <Label htmlFor="date">Date</Label>
                    <Input
                        id="date"
                        type="date"
                        required
                        value={form.data.date}
                        onChange={(event) =>
                            form.setData('date', event.target.value)
                        }
                    />
                    <InputError message={form.errors.date} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="eaten_at">Heure</Label>
                    <Input
                        id="eaten_at"
                        type="time"
                        value={form.data.eaten_at}
                        onChange={(event) =>
                            form.setData('eaten_at', event.target.value)
                        }
                    />
                    <InputError message={form.errors.eaten_at} />
                </div>
            </div>

            <Button
                type="submit"
                disabled={form.processing || (!entry && !attached)}
                className="w-full"
            >
                {entry ? 'Enregistrer' : 'Ajouter au journal'}
            </Button>
        </form>
    );
}
