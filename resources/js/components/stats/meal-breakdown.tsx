import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { formatNumber } from '@/lib/nutrition';
import { shortDate } from '@/lib/stats';
import type { MealsProps } from '@/types/stats';

const SERIES_COLORS = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
];

const NONE = 'Sans libellé';
const name = (label: string | null) => label ?? NONE;

/** Stacked per-day bars only stay readable on short windows. */
const MAX_DAYS_FOR_DAILY_CHART = 90;

export function MealBreakdown({
    meals,
    periodDays,
}: {
    meals: MealsProps;
    periodDays: number;
}) {
    if (meals.labels.length === 0) {
        return null;
    }

    const names = meals.labels.map((meal) => name(meal.label));
    const byDate = new Map<string, Record<string, number | string>>();
    for (const day of meals.days) {
        const row = byDate.get(day.date) ?? {
            date: day.date,
            label: shortDate(day.date),
        };
        row[name(day.label)] = day.kcal;
        byDate.set(day.date, row);
    }
    const data = [...byDate.values()];
    const total = meals.labels.reduce((sum, meal) => sum + meal.total_kcal, 0);

    return (
        <section aria-label="Répartition par repas" className="space-y-3">
            <h2 className="font-heading text-lg font-bold">
                Répartition par repas
            </h2>

            <ul className="divide-y rounded-xl border bg-card shadow-soft">
                {meals.labels.map((meal, index) => (
                    <li
                        key={name(meal.label)}
                        className="flex items-center gap-3 p-3"
                    >
                        <span
                            aria-hidden
                            className="size-3 shrink-0 rounded-full"
                            style={{
                                background:
                                    SERIES_COLORS[index % SERIES_COLORS.length],
                            }}
                        />
                        <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">
                                {name(meal.label)}
                            </p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                                {meal.avg_per_tracked_day === null
                                    ? '—'
                                    : `${formatNumber(meal.avg_per_tracked_day)} kcal par jour suivi`}{' '}
                                ·{' '}
                                {formatNumber((meal.total_kcal / total) * 100)}{' '}
                                %
                            </p>
                        </div>
                        <p className="font-heading font-bold tabular-nums">
                            {formatNumber(meal.total_kcal)} kcal
                        </p>
                    </li>
                ))}
            </ul>

            {periodDays <= MAX_DAYS_FOR_DAILY_CHART && (
                <div
                    role="img"
                    aria-label="Calories par jour et par repas"
                    className="rounded-xl border bg-card p-3 shadow-soft"
                >
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart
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
                                cursor={{ fill: 'var(--muted)', opacity: 0.5 }}
                                contentStyle={{
                                    background: 'var(--popover)',
                                    border: '1px solid var(--border)',
                                    borderRadius: 8,
                                    color: 'var(--popover-foreground)',
                                }}
                            />
                            {names.map((label, index) => (
                                <Bar
                                    key={label}
                                    dataKey={label}
                                    stackId="meals"
                                    fill={
                                        SERIES_COLORS[
                                            index % SERIES_COLORS.length
                                        ]
                                    }
                                    isAnimationActive={false}
                                />
                            ))}
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}
        </section>
    );
}
