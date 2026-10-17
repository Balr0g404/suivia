import { router } from '@inertiajs/react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { index } from '@/routes/weight';
import type { WeightPeriodProps } from '@/types/weight';

const OPTIONS = [
    ['30', '30 jours'],
    ['90', '90 jours'],
    ['12m', '12 mois'],
    ['all', 'Tout'],
] as const;

export function WeightPeriodPicker({ period }: { period: WeightPeriodProps }) {
    return (
        <ToggleGroup
            type="single"
            variant="outline"
            value={period.key}
            aria-label="Période"
            className="flex-wrap justify-start"
            onValueChange={(value) => {
                if (value) {
                    router.get(
                        index({ query: { period: value } }),
                        {},
                        { preserveScroll: true },
                    );
                }
            }}
        >
            {OPTIONS.map(([value, label]) => (
                <ToggleGroupItem key={value} value={value}>
                    {label}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    );
}
