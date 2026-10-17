import { Beef, Candy, Droplet, Flame, Gem, Leaf, Wheat } from 'lucide-react';
import { StatCard } from '@/components/stat-card';
import { formatNumber } from '@/lib/nutrition';
import type { MacrosProps } from '@/types/stats';

const MACROS = [
    ['protein', 'Protéines', Beef],
    ['carbs', 'Glucides', Wheat],
    ['sugars', 'Sucres', Candy],
    ['fat', 'Lipides', Droplet],
    ['saturated_fat', 'Saturés', Flame],
    ['fiber', 'Fibres', Leaf],
    ['salt', 'Sel', Gem],
] as const;

export function MacrosCard({ macros }: { macros: MacrosProps }) {
    return (
        <section aria-label="Nutriments" className="space-y-3">
            <h2 className="font-heading text-lg font-bold">Nutriments</h2>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {MACROS.map(([key, label, icon]) => {
                    const macro = macros[key];

                    return (
                        <StatCard
                            key={key}
                            icon={icon}
                            label={`${label} / jour`}
                            value={
                                macro.avg_per_day === null
                                    ? '—'
                                    : `${formatNumber(macro.avg_per_day, 1)} g`
                            }
                            hint={
                                macro.partial
                                    ? `partiel : ${macro.counted}/${macros.entries_count} entrées`
                                    : undefined
                            }
                        />
                    );
                })}
            </dl>
        </section>
    );
}
