import { Form } from '@inertiajs/react';
import FoodController from '@/actions/App/Http/Controllers/FoodController';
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
import type { FoodItem } from '@/types/journal';

type Props = {
    food: FoodItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

const FIELDS = [
    ['kcal_per_100g', 'kcal / 100 g', 900],
    ['protein_per_100g', 'Protéines (g)', 100],
    ['carbs_per_100g', 'Glucides (g)', 100],
    ['fat_per_100g', 'Lipides (g)', 100],
] as const;

export function FoodForm({ food, open, onOpenChange }: Props) {
    const action = food
        ? FoodController.update.form(food.id)
        : FoodController.store.form();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {food ? 'Modifier l’aliment' : 'Nouvel aliment'}
                    </DialogTitle>
                    <DialogDescription>
                        Valeurs pour 100 g. Modifier un aliment ne change pas
                        les entrées déjà saisies.
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <Form
                        key={food?.id ?? 'new'}
                        {...action}
                        onSuccess={() => onOpenChange(false)}
                        className="space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="food-name">Nom</Label>
                                    <Input
                                        id="food-name"
                                        name="name"
                                        required
                                        defaultValue={food?.name ?? ''}
                                    />
                                    <InputError message={errors.name} />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    {FIELDS.map(([field, label, max]) => (
                                        <div key={field} className="grid gap-2">
                                            <Label htmlFor={field}>
                                                {label}
                                            </Label>
                                            <Input
                                                id={field}
                                                name={field}
                                                type="number"
                                                inputMode="decimal"
                                                step="0.01"
                                                min="0"
                                                max={max}
                                                required={
                                                    field === 'kcal_per_100g'
                                                }
                                                defaultValue={
                                                    food?.[field] ?? ''
                                                }
                                            />
                                            <InputError
                                                message={errors[field]}
                                            />
                                        </div>
                                    ))}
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
