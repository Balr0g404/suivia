import { useEffect, useId, useState } from 'react';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { search } from '@/routes/foods';
import type { FoodItem } from '@/types/journal';

type Props = {
    value: string;
    onChange: (text: string) => void;
    onSelect: (food: FoodItem) => void;
    error?: string;
};

export function FoodAutocomplete({ value, onChange, onSelect, error }: Props) {
    const listId = useId();
    const [open, setOpen] = useState(false);
    const [results, setResults] = useState<FoodItem[]>([]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(() => {
            fetch(search.url({ query: { q: value } }), {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            })
                .then((response) => (response.ok ? response.json() : []))
                .then((foods: FoodItem[]) => setResults(foods))
                .catch(() => undefined);
        }, 200);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [value, open]);

    return (
        <div className="relative grid gap-2">
            <Label htmlFor="name">Aliment</Label>
            <Input
                id="name"
                name="name"
                value={value}
                required
                autoComplete="off"
                role="combobox"
                aria-expanded={open && results.length > 0}
                aria-controls={listId}
                placeholder="Ex. : pâtes complètes"
                onChange={(event) => {
                    onChange(event.target.value);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => setTimeout(() => setOpen(false), 150)}
                onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                        setOpen(false);
                    }
                }}
            />
            {open && results.length > 0 && (
                <ul
                    id={listId}
                    role="listbox"
                    className="absolute top-full z-30 mt-1 max-h-56 w-full overflow-auto rounded-md border bg-popover p-1 shadow-md"
                >
                    {results.map((food) => (
                        <li key={food.id} role="option" aria-selected={false}>
                            <button
                                type="button"
                                className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => {
                                    onSelect(food);
                                    setOpen(false);
                                }}
                            >
                                <span>{food.name}</span>
                                <span className="text-xs text-muted-foreground">
                                    {food.kcal_per_100g} kcal/100 g
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <InputError message={error} />
        </div>
    );
}
