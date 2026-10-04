import type { TransitSummary } from '@/types/transit';

export function DaySummary({ summary }: { summary: TransitSummary }) {
    const tiles = [
        { label: 'Mictions', value: summary.voids },
        { label: 'dont nycturies', value: summary.nocturias },
        { label: 'Selles', value: summary.stools },
    ];

    return (
        <dl className="grid grid-cols-3 gap-3 text-center">
            {tiles.map((tile) => (
                <div key={tile.label} className="rounded-lg border p-3">
                    <dt className="text-xs text-muted-foreground">
                        {tile.label}
                    </dt>
                    <dd className="text-2xl font-semibold tabular-nums">
                        {tile.value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}
