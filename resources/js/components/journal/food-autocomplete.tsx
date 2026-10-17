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
    const [active, setActive] = useState(-1);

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
                .then((foods: FoodItem[]) => {
                    setResults(foods);
                    setActive(-1);
                })
                .catch(() => undefined);
        }, 200);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [value, open]);

    const expanded = open && results.length > 0;
    const optionId = (index: number) => `${listId}-option-${index}`;

    const choose = (food: FoodItem) => {
        onSelect(food);
        setOpen(false);
        setActive(-1);
    };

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
                aria-autocomplete="list"
                aria-expanded={expanded}
                aria-controls={listId}
                aria-activedescendant={
                    expanded && active >= 0 ? optionId(active) : undefined
                }
                placeholder="Ex. : pâtes complètes"
                onChange={(event) => {
                    onChange(event.target.value);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => setOpen(false)}
                onKeyDown={(event) => {
                    if (event.key === 'ArrowDown') {
                        event.preventDefault();
                        setOpen(true);
                        setActive((current) =>
                            results.length === 0
                                ? -1
                                : (current + 1) % results.length,
                        );
                    } else if (event.key === 'ArrowUp') {
                        event.preventDefault();
                        setActive((current) =>
                            results.length === 0
                                ? -1
                                : (current - 1 + results.length) %
                                  results.length,
                        );
                    } else if (
                        event.key === 'Enter' &&
                        expanded &&
                        active >= 0
                    ) {
                        event.preventDefault();
                        choose(results[active]);
                    } else if (event.key === 'Escape' && expanded) {
                        event.stopPropagation();
                        setOpen(false);
                        setActive(-1);
                    }
                }}
            />
            <ul
                id={listId}
                role="listbox"
                hidden={!expanded}
                className="absolute top-full z-30 mt-1 max-h-56 w-full overflow-auto rounded-md border bg-popover p-1 shadow-md"
            >
                {results.map((food, index) => (
                    <li
                        key={food.id}
                        id={optionId(index)}
                        role="option"
                        aria-selected={index === active}
                        className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-sm hover:bg-accent ${
                            index === active ? 'bg-accent' : ''
                        }`}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => choose(food)}
                    >
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                            {food.name}
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                            {food.kcal_per_100g} kcal/100 g
                        </span>
                    </li>
                ))}
            </ul>
            <InputError message={error} />
        </div>
    );
}
