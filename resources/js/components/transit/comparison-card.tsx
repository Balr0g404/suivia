import { useShowBristol } from '@/hooks/use-show-bristol';
import { router } from '@inertiajs/react';
import { TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatNumber } from '@/lib/nutrition';
import { longDay } from '@/lib/stats';
import { KIND_LABELS } from '@/lib/transit';
import { stats } from '@/routes/transit';
import type {
    ComparisonProps,
    ComparisonWindow,
    Delta,
    InterventionRef,
    TransitStatsProps,
} from '@/types/transit';

type Props = {
    interventions: InterventionRef[];
    selected: number | null;
    beforeDays: number;
    comparison: ComparisonProps | null;
    period: TransitStatsProps['period'];
};

const BEFORE_OPTIONS = [7, 14, 30, 60] as const;

const ROWS: { key: string; label: string; unit: string; digits: number }[] = [
    { key: 'voids_avg', label: 'Mictions par jour', unit: '', digits: 1 },
    { key: 'nocturias_avg', label: 'Nycturies par jour', unit: '', digits: 1 },
    {
        key: 'urgent_episodes_avg',
        label: 'Urgences marquées par jour',
        unit: '',
        digits: 1,
    },
    { key: 'urgency_avg', label: 'Urgence moyenne', unit: '', digits: 1 },
    { key: 'leaks_avg', label: 'Fuites par jour', unit: '', digits: 1 },
    {
        key: 'day_interval_min',
        label: 'Intervalle de jour',
        unit: ' min',
        digits: 0,
    },
    {
        key: 'night_interval_min',
        label: 'Intervalle de nycturie',
        unit: ' min',
        digits: 0,
    },
    { key: 'stools_avg', label: 'Selles par jour', unit: '', digits: 1 },
    { key: 'bristol_avg', label: 'Bristol moyen', unit: '', digits: 1 },
];

const fmt = (value: number | null, unit: string, digits: number) =>
    value === null ? '—' : `${formatNumber(value, digits)}${unit}`;

function DeltaCell({
    delta,
    digits,
    unit,
}: {
    delta: Delta | undefined;
    digits: number;
    unit: string;
}) {
    if (!delta || delta.abs === null) {
        return <span className="text-muted-foreground">—</span>;
    }

    const sign = delta.abs > 0 ? '+' : '';

    return (
        <span className="tabular-nums">
            {sign}
            {formatNumber(delta.abs, digits)}
            {unit}
            {delta.pct !== null && (
                <span className="text-muted-foreground">
                    {' '}
                    ({sign}
                    {formatNumber(delta.pct, 1)} %)
                </span>
            )}
        </span>
    );
}

function windowLabel(window: ComparisonWindow, name: string) {
    if (window === null) {
        return `${name} : non disponible`;
    }

    return `${name} : ${longDay(window.from)} → ${longDay(window.to)} (${window.summary.tracked_days} jour${window.summary.tracked_days > 1 ? 's' : ''} suivi${window.summary.tracked_days > 1 ? 's' : ''})`;
}

const SUMMARY_VALUE: Record<
    string,
    (w: NonNullable<ComparisonWindow>) => number | null
> = {
    voids_avg: (w) => w.summary.voids.avg,
    nocturias_avg: (w) => w.summary.nocturias_avg,
    urgent_episodes_avg: (w) => w.summary.urgent_episodes_avg,
    urgency_avg: (w) => w.summary.urgency_avg,
    leaks_avg: (w) => w.summary.leaks_avg,
    day_interval_min: (w) => w.summary.day_interval_min,
    night_interval_min: (w) => w.summary.night_interval_min,
    stools_avg: (w) => w.summary.stools.avg,
    bristol_avg: (w) => w.summary.bristol_avg,
};

export function ComparisonCard({
    interventions,
    selected,
    beforeDays,
    comparison,
    period,
}: Props) {
    const [showBristol] = useShowBristol();

    const go = (query: Record<string, string>) => {
        const base: Record<string, string> = {
            period: period.key,
            before: String(beforeDays),
        };

        if (period.key === 'custom') {
            base.from = period.from;
            base.to = period.to;
        }

        if (selected !== null) {
            base.intervention = String(selected);
        }

        const merged = { ...base, ...query };

        for (const key of Object.keys(merged)) {
            if (merged[key] === '') {
                delete merged[key];
            }
        }

        router.get(stats({ query: merged }), {}, { preserveScroll: true });
    };

    return (
        <section
            aria-label="Comparaison avant, pendant, après"
            className="space-y-3"
        >
            <h2 className="font-heading text-lg font-bold">
                Comparer autour d’une intervention
            </h2>

            {interventions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    Ajoutez une intervention dans l’onglet « Interventions »
                    pour comparer vos statistiques avant, pendant et après.
                </p>
            ) : (
                <div className="space-y-3 rounded-xl border bg-card p-4 shadow-soft">
                    <div className="flex flex-wrap items-end gap-4">
                        <div className="grid gap-1.5">
                            <label
                                htmlFor="compare-intervention"
                                className="text-sm font-medium"
                            >
                                Intervention
                            </label>
                            <select
                                id="compare-intervention"
                                value={selected ?? ''}
                                onChange={(event) =>
                                    go({ intervention: event.target.value })
                                }
                                className="h-9 rounded-md border bg-background px-3 text-sm"
                            >
                                <option value="">Choisir…</option>
                                {interventions.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.name} ({KIND_LABELS[item.kind]})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid gap-1.5">
                            <span className="text-sm font-medium">
                                Durée « avant »
                            </span>
                            <ToggleGroup
                                type="single"
                                variant="outline"
                                value={String(beforeDays)}
                                aria-label="Durée de la fenêtre avant"
                                onValueChange={(value) =>
                                    value && go({ before: value })
                                }
                            >
                                {BEFORE_OPTIONS.map((days) => (
                                    <ToggleGroupItem
                                        key={days}
                                        value={String(days)}
                                    >
                                        {days} j
                                    </ToggleGroupItem>
                                ))}
                            </ToggleGroup>
                        </div>
                    </div>

                    {comparison === null ? (
                        <p className="text-sm text-muted-foreground">
                            Choisissez une intervention pour afficher la
                            comparaison.
                        </p>
                    ) : (
                        <>
                            <ul className="space-y-1 text-xs text-muted-foreground">
                                <li>
                                    {windowLabel(
                                        comparison.windows.before,
                                        'Avant',
                                    )}
                                </li>
                                <li>
                                    {windowLabel(
                                        comparison.windows.during,
                                        'Pendant',
                                    )}
                                </li>
                                <li>
                                    {windowLabel(
                                        comparison.windows.after,
                                        'Après',
                                    )}
                                </li>
                            </ul>

                            {(['before', 'during', 'after'] as const)
                                .filter((name) => comparison.low_data[name])
                                .map((name) => (
                                    <p
                                        key={name}
                                        role="note"
                                        className="flex items-center gap-2 text-sm text-budget-near"
                                    >
                                        <TriangleAlert
                                            className="size-4"
                                            aria-hidden
                                        />
                                        Peu de données sur la fenêtre «{' '}
                                        {name === 'before'
                                            ? 'avant'
                                            : name === 'during'
                                              ? 'pendant'
                                              : 'après'}{' '}
                                        » (moins de 7 jours suivis) : à
                                        interpréter avec prudence.
                                    </p>
                                ))}

                            {comparison.overlaps.length > 0 && (
                                <p
                                    role="note"
                                    className="flex items-start gap-2 text-sm text-budget-near"
                                >
                                    <TriangleAlert
                                        className="mt-0.5 size-4 shrink-0"
                                        aria-hidden
                                    />
                                    <span>
                                        D’autres interventions chevauchent ces
                                        fenêtres :{' '}
                                        {comparison.overlaps
                                            .map((other) => other.name)
                                            .join(', ')}
                                        . Leurs effets se mélangent.
                                    </span>
                                </p>
                            )}

                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[34rem] text-sm tabular-nums">
                                    <thead className="text-left text-xs text-muted-foreground">
                                        <tr>
                                            <th className="py-1 font-medium">
                                                Indicateur
                                            </th>
                                            <th className="py-1 text-right font-medium">
                                                Avant
                                            </th>
                                            <th className="py-1 text-right font-medium">
                                                Pendant{' '}
                                                <Badge variant="outline">
                                                    écart
                                                </Badge>
                                            </th>
                                            <th className="py-1 text-right font-medium">
                                                Après{' '}
                                                <Badge variant="outline">
                                                    écart
                                                </Badge>
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ROWS.filter(
                                            (row) =>
                                                showBristol ||
                                                row.key !== 'bristol_avg',
                                        ).map((row) => {
                                            const read = SUMMARY_VALUE[row.key];
                                            const { before, during, after } =
                                                comparison.windows;

                                            return (
                                                <tr
                                                    key={row.key}
                                                    className="border-t align-top"
                                                >
                                                    <td className="py-1.5 pr-2">
                                                        {row.label}
                                                    </td>
                                                    <td className="py-1.5 text-right">
                                                        {before
                                                            ? fmt(
                                                                  read(before),
                                                                  row.unit,
                                                                  row.digits,
                                                              )
                                                            : '—'}
                                                    </td>
                                                    <td className="py-1.5 text-right">
                                                        {during
                                                            ? fmt(
                                                                  read(during),
                                                                  row.unit,
                                                                  row.digits,
                                                              )
                                                            : '—'}
                                                        <div className="text-xs">
                                                            <DeltaCell
                                                                delta={
                                                                    comparison
                                                                        .deltas
                                                                        .during[
                                                                        row.key
                                                                    ]
                                                                }
                                                                digits={Math.max(
                                                                    row.digits,
                                                                    1,
                                                                )}
                                                                unit={row.unit}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td className="py-1.5 text-right">
                                                        {after
                                                            ? fmt(
                                                                  read(after),
                                                                  row.unit,
                                                                  row.digits,
                                                              )
                                                            : '—'}
                                                        <div className="text-xs">
                                                            <DeltaCell
                                                                delta={
                                                                    comparison
                                                                        .deltas
                                                                        .after[
                                                                        row.key
                                                                    ]
                                                                }
                                                                digits={Math.max(
                                                                    row.digits,
                                                                    1,
                                                                )}
                                                                unit={row.unit}
                                                            />
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            )}
        </section>
    );
}
