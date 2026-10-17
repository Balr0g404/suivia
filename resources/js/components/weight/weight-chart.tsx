import {
    CartesianGrid,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { formatNumber } from '@/lib/nutrition';
import { longDay, shortDate } from '@/lib/stats';
import type { WeightPoint } from '@/types/weight';

type Point = { date: string; label: string; weight: number };

function WeightTooltip({
    active,
    payload,
}: {
    active?: boolean;
    payload?: { payload: Point }[];
}) {
    const point = payload?.[0]?.payload;

    if (!active || !point) {
        return null;
    }

    return (
        <div className="rounded-lg border bg-popover px-3 py-2 text-sm shadow-soft">
            <p className="font-medium">{longDay(point.date)}</p>
            <p className="tabular-nums">{formatNumber(point.weight, 1)} kg</p>
        </div>
    );
}

export function WeightChart({
    series,
    targetKg,
}: {
    series: WeightPoint[];
    targetKg?: number | null;
}) {
    if (series.length === 0) {
        return null;
    }

    const data: Point[] = series.map((point) => ({
        date: point.date,
        label: shortDate(point.date),
        weight: point.weight_kg,
    }));
    const values = [
        ...data.map((point) => point.weight),
        ...(targetKg == null ? [] : [targetKg]),
    ];
    const domain: [number, number] = [
        Math.floor(Math.min(...values) - 1),
        Math.ceil(Math.max(...values) + 1),
    ];

    return (
        <section aria-label="Courbe du poids" className="space-y-3">
            <h2 className="font-heading text-lg font-bold">Courbe du poids</h2>
            <div
                role="img"
                aria-label={`Courbe de ${series.length} pesée${series.length > 1 ? 's' : ''}${targetKg == null ? '' : `, objectif ${formatNumber(targetKg, 1)} kg`}`}
                className="rounded-xl border bg-card p-3 shadow-soft"
            >
                <ResponsiveContainer width="100%" height={260}>
                    <LineChart
                        data={data}
                        margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                    >
                        <CartesianGrid
                            vertical={false}
                            stroke="var(--border)"
                        />
                        <XAxis
                            dataKey="label"
                            tickLine={false}
                            axisLine={false}
                            minTickGap={24}
                            tick={{
                                fill: 'var(--muted-foreground)',
                                fontSize: 12,
                            }}
                        />
                        <YAxis
                            domain={domain}
                            tickLine={false}
                            axisLine={false}
                            width={40}
                            tick={{
                                fill: 'var(--muted-foreground)',
                                fontSize: 12,
                            }}
                        />
                        <Tooltip content={<WeightTooltip />} />
                        {targetKg != null && (
                            <ReferenceLine
                                y={targetKg}
                                stroke="var(--budget-under)"
                                strokeDasharray="5 4"
                                strokeWidth={2}
                            />
                        )}
                        <Line
                            dataKey="weight"
                            type="monotone"
                            stroke="var(--primary)"
                            strokeWidth={2.5}
                            dot={{ r: 3, fill: 'var(--primary)' }}
                            activeDot={{ r: 5 }}
                            isAnimationActive={false}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
            <details className="rounded-xl border bg-card text-sm">
                <summary className="cursor-pointer px-4 py-2 font-medium">
                    Voir les données
                </summary>
                <div className="max-h-72 overflow-auto px-4 pb-3">
                    <table className="w-full tabular-nums">
                        <thead className="text-left text-xs text-muted-foreground">
                            <tr>
                                <th className="py-1 font-medium">Jour</th>
                                <th className="py-1 text-right font-medium">
                                    Poids (kg)
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((point) => (
                                <tr key={point.date} className="border-t">
                                    <td className="py-1">
                                        {longDay(point.date)}
                                    </td>
                                    <td className="py-1 text-right">
                                        {formatNumber(point.weight, 1)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </section>
    );
}
