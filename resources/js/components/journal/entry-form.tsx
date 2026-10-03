import { Form } from '@inertiajs/react';
import { useState } from 'react';
import FoodEntryController from '@/actions/App/Http/Controllers/FoodEntryController';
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
import { amount, formatNumber } from '@/lib/nutrition';
import type { Entry, FoodItem } from '@/types/journal';
import { FoodAutocomplete } from './food-autocomplete';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    date: string;
    entry: Entry | null;
};

export function EntryForm({ open, onOpenChange, date, entry }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {entry ? 'Modifier l’entrée' : 'Ajouter un aliment'}
                    </DialogTitle>
                    <DialogDescription>
                        Quantité en grammes et calories pour 100 g.
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <EntryFields
                        key={entry?.id ?? 'new'}
                        date={date}
                        entry={entry}
                        onDone={() => onOpenChange(false)}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

const text = (value: number | null | undefined) =>
    value === null || value === undefined ? '' : String(value);

function EntryFields({
    date,
    entry,
    onDone,
}: {
    date: string;
    entry: Entry | null;
    onDone: () => void;
}) {
    const [name, setName] = useState(entry?.name ?? '');
    const [foodId, setFoodId] = useState<number | null>(entry?.food_id ?? null);
    const [quantity, setQuantity] = useState(text(entry?.quantity_g));
    const [kcal, setKcal] = useState(text(entry?.kcal_per_100g));
    const [protein, setProtein] = useState(text(entry?.protein_per_100g));
    const [carbs, setCarbs] = useState(text(entry?.carbs_per_100g));
    const [fat, setFat] = useState(text(entry?.fat_per_100g));
    const [macrosOpen, setMacrosOpen] = useState(
        [
            entry?.protein_per_100g,
            entry?.carbs_per_100g,
            entry?.fat_per_100g,
        ].some((value) => value !== null && value !== undefined),
    );

    const quantityValue = parseFloat(quantity);
    const kcalValue = parseFloat(kcal);
    const live =
        Number.isFinite(quantityValue) && Number.isFinite(kcalValue)
            ? amount(quantityValue, kcalValue)
            : null;

    const select = (food: FoodItem) => {
        setName(food.name);
        setFoodId(food.id);
        setKcal(text(food.kcal_per_100g));
        setProtein(text(food.protein_per_100g));
        setCarbs(text(food.carbs_per_100g));
        setFat(text(food.fat_per_100g));
        if (
            [
                food.protein_per_100g,
                food.carbs_per_100g,
                food.fat_per_100g,
            ].some((value) => value !== null)
        ) {
            setMacrosOpen(true);
        }
    };

    const action = entry
        ? FoodEntryController.update.form(entry.id)
        : FoodEntryController.store.form();

    return (
        <Form {...action} onSuccess={onDone} className="space-y-4">
            {({ processing, errors }) => (
                <>
                    <input type="hidden" name="food_id" value={foodId ?? ''} />

                    <FoodAutocomplete
                        value={name}
                        onChange={(value) => {
                            setName(value);
                            setFoodId(null);
                        }}
                        onSelect={select}
                        error={errors.name}
                    />
                    <InputError message={errors.food_id} />

                    <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-2">
                            <Label htmlFor="quantity_g">Quantité (g)</Label>
                            <Input
                                id="quantity_g"
                                name="quantity_g"
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min="0.01"
                                required
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                            />
                            <InputError message={errors.quantity_g} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="kcal_per_100g">kcal / 100 g</Label>
                            <Input
                                id="kcal_per_100g"
                                name="kcal_per_100g"
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min="0"
                                max="900"
                                required
                                value={kcal}
                                onChange={(e) => setKcal(e.target.value)}
                            />
                            <InputError message={errors.kcal_per_100g} />
                        </div>
                    </div>

                    <p
                        aria-live="polite"
                        className="rounded-md bg-muted p-3 text-center text-lg font-semibold tabular-nums"
                    >
                        {live === null ? '—' : `${formatNumber(live, 1)} kcal`}
                    </p>

                    <details
                        className="rounded-md border p-3"
                        open={macrosOpen}
                        onToggle={(event) =>
                            setMacrosOpen(event.currentTarget.open)
                        }
                    >
                        <summary className="cursor-pointer text-sm font-medium">
                            Macros (optionnel, g pour 100 g)
                        </summary>
                        <div className="mt-3 grid grid-cols-3 gap-3">
                            {[
                                [
                                    'protein_per_100g',
                                    'Protéines',
                                    protein,
                                    setProtein,
                                ],
                                ['carbs_per_100g', 'Glucides', carbs, setCarbs],
                                ['fat_per_100g', 'Lipides', fat, setFat],
                            ].map(([field, label, value, setter]) => (
                                <div
                                    key={field as string}
                                    className="grid gap-2"
                                >
                                    <Label htmlFor={field as string}>
                                        {label as string}
                                    </Label>
                                    <Input
                                        id={field as string}
                                        name={field as string}
                                        type="number"
                                        inputMode="decimal"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        value={value as string}
                                        onChange={(e) =>
                                            (setter as (v: string) => void)(
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <InputError
                                        message={
                                            errors[field as string] as
                                                | string
                                                | undefined
                                        }
                                    />
                                </div>
                            ))}
                        </div>
                    </details>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-2">
                            <Label htmlFor="date">Date</Label>
                            <Input
                                id="date"
                                name="date"
                                type="date"
                                required
                                defaultValue={date}
                            />
                            <InputError message={errors.date} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="eaten_at">Heure (optionnel)</Label>
                            <Input
                                id="eaten_at"
                                name="eaten_at"
                                type="time"
                                defaultValue={entry?.eaten_at ?? ''}
                            />
                            <InputError message={errors.eaten_at} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="label">Libellé (optionnel)</Label>
                        <Input
                            id="label"
                            name="label"
                            maxLength={60}
                            placeholder="déjeuner, goûter…"
                            defaultValue={entry?.label ?? ''}
                        />
                        <InputError message={errors.label} />
                    </div>

                    {foodId === null && (
                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                name="save_to_catalog"
                                value="1"
                                className="size-4"
                            />
                            Enregistrer dans mes aliments
                        </label>
                    )}

                    <Button
                        type="submit"
                        disabled={processing}
                        className="w-full"
                    >
                        {entry ? 'Enregistrer' : 'Ajouter'}
                    </Button>
                </>
            )}
        </Form>
    );
}
