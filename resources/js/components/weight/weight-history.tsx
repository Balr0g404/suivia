import { router } from '@inertiajs/react';
import { Scale, Trash2 } from 'lucide-react';
import WeightController from '@/actions/App/Http/Controllers/WeightController';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/lib/nutrition';
import { longDay } from '@/lib/stats';
import type { WeightEntryRow } from '@/types/weight';

export function WeightHistory({ entries }: { entries: WeightEntryRow[] }) {
    return (
        <section aria-label="Historique des pesées">
            <h2 className="mb-2 px-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Historique
            </h2>
            {entries.length === 0 ? (
                <EmptyState
                    icon={Scale}
                    title="Aucune pesée sur cette période"
                    description="Enregistrez votre poids pour suivre son évolution."
                />
            ) : (
                <ul className="divide-y rounded-xl border bg-card shadow-soft">
                    {entries.map((entry) => (
                        <li
                            key={entry.id}
                            className="flex items-center gap-3 p-4"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="font-heading font-bold tabular-nums">
                                    {formatNumber(entry.weight_kg, 1)} kg
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {longDay(entry.date)}
                                </p>
                            </div>
                            {entry.delta_kg !== null && (
                                <p
                                    className={`text-sm font-medium tabular-nums ${entry.delta_kg > 0 ? 'text-budget-near' : entry.delta_kg < 0 ? 'text-budget-under' : 'text-muted-foreground'}`}
                                >
                                    {entry.delta_kg > 0 ? '+' : ''}
                                    {formatNumber(entry.delta_kg, 1)} kg
                                </p>
                            )}
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Supprimer la pesée du ${longDay(entry.date)}`}
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            `Supprimer la pesée de ${formatNumber(entry.weight_kg, 1)} kg ?`,
                                        )
                                    ) {
                                        router.delete(
                                            WeightController.destroy.url(
                                                entry.id,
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
        </section>
    );
}
