import {
    Bar,
    CartesianGrid,
    ComposedChart,
    ReferenceArea,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { longDay, shortDate } from '@/lib/stats';
import type { InterventionBand, TransitSeriesDay } from '@/types/transit';

function DayTooltip({
    active,
    payload,
}: {
    active?: boolean;
    payload?: { payload: TransitSeriesDay }[];
}) {
    const day = payload?.[0]?.payload;

    if (!active || !day) {
        return null;
    }

    return (
        <div className="rounded-lg border bg-popover px-3 py-2 text-sm shadow-soft">
            <p className="font-medium">{longDay(day.date)}</p>
            {day.excluded ? (
                <p className="text-muted-foreground">
                    Journée exclue des statistiques
                </p>
            ) : day.tracked ? (
                <p className="tabular-nums">
                    {day.voids} miction{day.voids > 1 ? 's' : ''} dont{' '}
                    {day.nocturias} de nuit · {day.stools} selle
                    {day.stools > 1 ? 's' : ''}
                </p>
            ) : (
                <p className="text-muted-foreground">Aucun événement</p>
            )}
        </div>
    );
}

export function TransitChart({
    series,
    bands,
}: {
    series: TransitSeriesDay[];
    bands: InterventionBand[];
}) {
    const tracked = series.filter((day) => day.tracked).length;
    const excluded = series.filter((day) => day.excluded);
    const plural = excluded.length > 1 ? 's' : '';

    return (
        <section aria-label="Événements par jour" className="space-y-3">
            <h2 className="font-heading text-lg font-bold">
                Événements par jour
            </h2>
            <div
                role="img"
                aria-label={`Graphique de ${series.length} jours dont ${tracked} suivis${excluded.length > 0 ? ` et ${excluded.length} exclu${plural}` : ''} : mictions, nycturies et selles par jour, avec ${bands.length} intervention${bands.length > 1 ? 's' : ''} en bandes`}
                className="rounded-xl border bg-card p-3 shadow-soft"
            >
                <ResponsiveContainer width="100%" height={280}>
                    <ComposedChart
                        data={series}
                        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    >
                        <defs>
                            <pattern
                                id="excluded-day"
                                width="6"
                                height="6"
                                patternUnits="userSpaceOnUse"
                                patternTransform="rotate(45)"
                            >
                                <line
                                    y2="6"
                                    stroke="var(--muted-foreground)"
                                    strokeWidth="2"
                                />
                            </pattern>
                        </defs>
                        <CartesianGrid
                            vertical={false}
                            stroke="var(--border)"
                        />
                        <XAxis
                            dataKey="date"
                            tickFormatter={shortDate}
                            tickLine={false}
                            axisLine={false}
                            minTickGap={24}
                            tick={{
                                fill: 'var(--muted-foreground)',
                                fontSize: 12,
                            }}
                        />
                        <YAxis
                            allowDecimals={false}
                            tickLine={false}
                            axisLine={false}
                            width={32}
                            tick={{
                                fill: 'var(--muted-foreground)',
                                fontSize: 12,
                            }}
                        />
                        <Tooltip
                            content={<DayTooltip />}
                            cursor={{ fill: 'var(--muted)', opacity: 0.5 }}
                        />
                        {bands.map((band) => (
                            <ReferenceArea
                                key={band.id}
                                x1={band.from}
                                x2={band.to}
                                fill="var(--chart-2)"
                                fillOpacity={0.15}
                                stroke="var(--chart-2)"
                                strokeOpacity={0.4}
                                ifOverflow="extendDomain"
                            />
                        ))}
                        {excluded.map((day) => (
                            <ReferenceArea
                                key={day.date}
                                x1={day.date}
                                x2={day.date}
                                fill="url(#excluded-day)"
                                fillOpacity={0.5}
                            />
                        ))}
                        <Bar
                            dataKey="voids"
                            name="Mictions"
                            fill="var(--chart-1)"
                            radius={[3, 3, 0, 0]}
                            isAnimationActive={false}
                        />
                        <Bar
                            dataKey="nocturias"
                            name="Nycturies"
                            fill="var(--chart-3)"
                            radius={[3, 3, 0, 0]}
                            isAnimationActive={false}
                        />
                        <Bar
                            dataKey="stools"
                            name="Selles"
                            fill="var(--chart-4)"
                            radius={[3, 3, 0, 0]}
                            isAnimationActive={false}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>

            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5">
                    <span
                        className="size-2.5 rounded-sm"
                        style={{ background: 'var(--chart-1)' }}
                    />
                    Mictions
                </li>
                <li className="flex items-center gap-1.5">
                    <span
                        className="size-2.5 rounded-sm"
                        style={{ background: 'var(--chart-3)' }}
                    />
                    Nycturies
                </li>
                <li className="flex items-center gap-1.5">
                    <span
                        className="size-2.5 rounded-sm"
                        style={{ background: 'var(--chart-4)' }}
                    />
                    Selles
                </li>
                {excluded.length > 0 && (
                    <li className="flex items-center gap-1.5">
                        <span
                            className="size-2.5 rounded-sm"
                            style={{
                                background:
                                    'repeating-linear-gradient(45deg, var(--muted-foreground) 0 1.5px, transparent 1.5px 4px)',
                            }}
                        />
                        Journée{plural} exclue{plural}
                    </li>
                )}
                {bands.length > 0 && (
                    <li className="flex items-center gap-1.5">
                        <span
                            className="size-2.5 rounded-sm"
                            style={{
                                background: 'var(--chart-2)',
                                opacity: 0.4,
                            }}
                        />
                        Interventions :{' '}
                        {bands.map((band) => band.name).join(', ')}
                    </li>
                )}
            </ul>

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
                                    Mictions
                                </th>
                                <th className="py-1 text-right font-medium">
                                    Nycturies
                                </th>
                                <th className="py-1 text-right font-medium">
                                    Selles
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {series.map((day) => (
                                <tr key={day.date} className="border-t">
                                    <td className="py-1">
                                        {longDay(day.date)}
                                        {day.excluded && (
                                            <span className="ml-2 text-xs text-muted-foreground">
                                                Exclue
                                            </span>
                                        )}
                                    </td>
                                    <td className="py-1 text-right">
                                        {day.tracked ? day.voids : '—'}
                                    </td>
                                    <td className="py-1 text-right">
                                        {day.tracked ? day.nocturias : '—'}
                                    </td>
                                    <td className="py-1 text-right">
                                        {day.tracked ? day.stools : '—'}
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
