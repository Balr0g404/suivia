import { Form, Head, router } from '@inertiajs/react';
import { Apple, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import FoodController from '@/actions/App/Http/Controllers/FoodController';
import { FoodForm } from '@/components/journal/food-form';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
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

            <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Mes aliments"
                    description="Votre carnet d’aliments, réutilisable dans le journal."
                    actions={
                        <Button
                            className="min-h-11"
                            onClick={() => {
                                setEditing(null);
                                setOpen(true);
                            }}
                        >
                            <Plus /> Ajouter
                        </Button>
                    }
                />

                <Form
                    {...FoodController.index.form()}
                    options={{ preserveState: true }}
                    className="flex flex-wrap gap-2"
                >
                    <Input
                        name="q"
                        type="search"
                        defaultValue={q}
                        aria-label="Rechercher un aliment"
                        placeholder="Rechercher…"
                        className="h-11 min-w-0 flex-1 basis-48"
                    />
                    <Button
                        type="submit"
                        variant="outline"
                        className="min-h-11"
                    >
                        Rechercher
                    </Button>
                </Form>

                {foods.length === 0 ? (
                    <EmptyState
                        icon={Apple}
                        title={q ? 'Aucun résultat' : 'Votre carnet est vide'}
                        description={
                            q
                                ? 'Aucun aliment ne correspond à cette recherche.'
                                : 'Ajoutez un aliment ici ou depuis le formulaire du journal.'
                        }
                    />
                ) : (
                    <ul className="divide-y rounded-xl border bg-card shadow-soft">
                        {foods.map((food) => (
                            <li
                                key={food.id}
                                className="flex items-center gap-2 px-4 py-2"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium [overflow-wrap:anywhere]">
                                        {food.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {food.brand && <>{food.brand} · </>}
                                        {formatNumber(
                                            food.kcal_per_100g,
                                            1,
                                        )}{' '}
                                        kcal / 100 g
                                        {food.barcode && <> · {food.barcode}</>}
                                    </p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-11 shrink-0"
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
                                    className="size-11 shrink-0"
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
