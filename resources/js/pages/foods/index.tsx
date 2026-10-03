import { Form, Head, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import FoodController from '@/actions/App/Http/Controllers/FoodController';
import { FoodForm } from '@/components/journal/food-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatNumber } from '@/lib/nutrition';
import { index } from '@/routes/foods';
import type { FoodItem } from '@/types/journal';

export default function FoodsIndex({
    foods,
    q,
}: {
    foods: FoodItem[];
    q: string;
}) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<FoodItem | null>(null);

    return (
        <>
            <Head title="Aliments" />

            <div className="mx-auto w-full max-w-2xl space-y-6 p-4">
                <div className="flex items-center justify-between gap-3">
                    <h1 className="text-xl font-semibold">Mes aliments</h1>
                    <Button
                        onClick={() => {
                            setEditing(null);
                            setOpen(true);
                        }}
                    >
                        <Plus /> Ajouter
                    </Button>
                </div>

                <Form
                    {...FoodController.index.form()}
                    options={{ preserveState: true }}
                    className="flex gap-2"
                >
                    <Input
                        name="q"
                        type="search"
                        defaultValue={q}
                        aria-label="Rechercher un aliment"
                        placeholder="Rechercher…"
                    />
                    <Button type="submit" variant="outline">
                        Rechercher
                    </Button>
                </Form>

                {foods.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                        {q
                            ? 'Aucun aliment ne correspond.'
                            : 'Votre carnet est vide. Ajoutez un aliment ici ou depuis le formulaire du journal.'}
                    </p>
                ) : (
                    <ul className="divide-y rounded-lg border">
                        {foods.map((food) => (
                            <li
                                key={food.id}
                                className="flex items-center gap-3 p-3"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium">
                                        {food.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatNumber(food.kcal_per_100g, 1)}{' '}
                                        kcal / 100 g
                                    </p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Modifier ${food.name}`}
                                    onClick={() => {
                                        setEditing(food);
                                        setOpen(true);
                                    }}
                                >
                                    <Pencil />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Supprimer ${food.name}`}
                                    onClick={() => {
                                        if (
                                            window.confirm(
                                                `Supprimer « ${food.name} » du carnet ?`,
                                            )
                                        ) {
                                            router.delete(
                                                FoodController.destroy.url(
                                                    food.id,
                                                ),
                                                { preserveScroll: true },
                                            );
                                        }
                                    }}
                                >
                                    <Trash2 />
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <FoodForm food={editing} open={open} onOpenChange={setOpen} />
        </>
    );
}

FoodsIndex.layout = {
    breadcrumbs: [{ title: 'Aliments', href: index() }],
};
