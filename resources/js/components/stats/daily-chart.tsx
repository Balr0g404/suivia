import {
    Bar,
    CartesianGrid,
    Cell,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { formatNumber } from '@/lib/nutrition';
import { dayStatus, longDay, shortDate, STATUS_COLOR } from '@/lib/stats';
import type { StatsDay } from '@/types/stats';

type Point = {
    date: string;
    label: string;
    kcal: number | null;
    budget: number | null;
};

function DayTooltip({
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
            <p className="tabular-nums">
                {point.kcal === null
                    ? 'Pas de saisie'
                    : `${formatNumber(point.kcal, 1)} kcal`}
            </p>
            {point.budget !== null && (
                <p className="text-muted-foreground tabular-nums">
                    Budget : {formatNumber(point.budget)} kcal
                </p>
            )}
        </div>
    );
}

export function DailyChart({ series }: { series: StatsDay[] }) {
    const data: Point[] = series.map((day) => ({
        date: day.date,
        label: shortDate(day.date),
        kcal: day.kcal,
        budget: day.budget,
    }));
    const tracked = series.filter((day) => day.kcal !== null).length;

    return (
        <section aria-label="Calories par jour" className="space-y-3">
            <h2 className="font-heading text-lg font-bold">
                Calories par jour
            </h2>
            <div
                role="img"
                aria-label={`Graphique des calories de ${series.length} jours, dont ${tracked} suivis, comparées au budget quotidien`}
                className="rounded-xl border bg-card p-3 shadow-soft"
            >
                <ResponsiveContainer width="100%" height={280}>
                    <ComposedChart
                        data={data}
                        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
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
                            tickLine={false}
                            axisLine={false}
                            width={44}
                            tick={{
                                fill: 'var(--muted-foreground)',
                                fontSize: 12,
                            }}
                        />
                        <Tooltip
                            content={<DayTooltip />}
                            cursor={{ fill: 'var(--muted)', opacity: 0.5 }}
                        />
                        <Bar
                            dataKey="kcal"
                            radius={[4, 4, 0, 0]}
                            isAnimationActive={false}
                        >
                            {data.map((point) => (
                                <Cell
                                    key={point.date}
                                    fill={
                                        STATUS_COLOR[
                                            point.kcal === null
                                                ? 'none'
                                                : dayStatus(
                                                      point.kcal,
                                                      point.budget,
                                                  )
                                        ]
                                    }
                                />
                            ))}
                        </Bar>
                        <Line
                            dataKey="budget"
                            type="stepAfter"
                            dot={false}
                            stroke="var(--foreground)"
                            strokeWidth={2}
                            strokeDasharray="5 4"
                            isAnimationActive={false}
                            connectNulls={false}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
            <details className="rounded-xl border bg-card text-sm">
                <summary className="cursor-pointer px-4 py-2 font-medium">
                    Voir les données jour par jour
                </summary>
                <div className="max-h-72 overflow-auto px-4 pb-3">
                    <table className="w-full tabular-nums">
                        <thead className="text-left text-xs text-muted-foreground">
                            <tr>
                                <th className="py-1 font-medium">Jour</th>
                                <th className="py-1 text-right font-medium">
                                    Calories
                                </th>
                                <th className="py-1 text-right font-medium">
                                    Budget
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
                                        {point.kcal === null
                                            ? '—'
                                            : formatNumber(point.kcal, 1)}
                                    </td>
                                    <td className="py-1 text-right">
                                        {point.budget === null
                                            ? '—'
                                            : formatNumber(point.budget)}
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
