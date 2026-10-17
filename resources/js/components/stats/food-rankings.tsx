import { useState } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatNumber } from '@/lib/nutrition';
import type { FoodRow, FoodsProps } from '@/types/stats';

const TABS = [
    ['by_kcal', 'Calories'],
    ['by_frequency', 'Fréquence'],
    ['by_density', 'Densité'],
] as const;

type Tab = (typeof TABS)[number][0];

function detail(tab: Tab, food: FoodRow): string {
    switch (tab) {
        case 'by_kcal':
            return `${formatNumber(food.total_kcal)} kcal · ${food.occurrences}×`;
        case 'by_frequency':
            return `${food.occurrences}× · ${formatNumber(food.total_kcal)} kcal`;
        case 'by_density':
            return `${formatNumber(food.density, 1)} kcal / 100 g · ${food.occurrences}× · ${formatNumber(food.total_g)} g`;
    }
}

export function FoodRankings({ foods }: { foods: FoodsProps }) {
    const [tab, setTab] = useState<Tab>('by_kcal');
    const rows = foods[tab];

    return (
        <section aria-label="Aliments" className="space-y-3">
            <h2 className="font-heading text-lg font-bold">Aliments</h2>
            <ToggleGroup
                type="single"
                variant="outline"
                value={tab}
                aria-label="Classement"
                className="justify-start"
                onValueChange={(value) => value && setTab(value as Tab)}
            >
                {TABS.map(([value, label]) => (
                    <ToggleGroupItem key={value} value={value}>
                        {label}
                    </ToggleGroupItem>
                ))}
            </ToggleGroup>
            <ol className="divide-y rounded-xl border bg-card shadow-soft">
                {rows.map((food, index) => (
                    <li key={food.name} className="flex items-center gap-3 p-3">
                        <span className="w-6 text-sm text-muted-foreground tabular-nums">
                            {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{food.name}</p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                                {detail(tab, food)}
                            </p>
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
}
