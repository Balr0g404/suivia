import { Droplets, Moon, Waves } from 'lucide-react';
import { StatCard } from '@/components/stat-card';
import type { TransitSummary } from '@/types/transit';

export function DaySummary({ summary }: { summary: TransitSummary }) {
    return (
        <dl className="grid grid-cols-3 gap-3">
            <StatCard
                icon={Droplets}
                label="Mictions"
                value={String(summary.voids)}
            />
            <StatCard
                icon={Moon}
                label="dont nycturies"
                value={String(summary.nocturias)}
            />
            <StatCard
                icon={Waves}
                label="Selles"
                value={String(summary.stools)}
            />
        </dl>
    );
}
