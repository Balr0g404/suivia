import { Beef, Droplet, Wheat } from 'lucide-react';
import { StatCard } from '@/components/stat-card';
import { formatNumber } from '@/lib/nutrition';
import type { MacrosProps } from '@/types/stats';

const MACROS = [
    ['protein', 'Protéines', Beef],
    ['carbs', 'Glucides', Wheat],
    ['fat', 'Lipides', Droplet],
] as const;

export function MacrosCard({ macros }: { macros: MacrosProps }) {
    return (
        <section aria-label="Macronutriments" className="space-y-3">
            <h2 className="font-heading text-lg font-bold">Macronutriments</h2>
            <dl className="grid grid-cols-3 gap-3">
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
