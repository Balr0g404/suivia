import { router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import WeightController from '@/actions/App/Http/Controllers/WeightController';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/lib/nutrition';
import { longDay } from '@/lib/stats';
import type { WeightEntryRow } from '@/types/weight';

export function WeightHistory({ entries }: { entries: WeightEntryRow[] }) {
    return (
        <section aria-label="Historique des pesées">
            <h2 className="mb-2 text-base font-semibold">Dernières pesées</h2>
            {entries.length === 0 ? (
                <p className="py-3 text-sm text-muted-foreground">
                    Aucune pesée sur cette période.
                </p>
            ) : (
                <ul className="divide-y">
                    {entries.map((entry) => (
                        <li
                            key={entry.id}
                            className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3"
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
                                <p className="text-xs font-medium text-muted-foreground tabular-nums">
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
