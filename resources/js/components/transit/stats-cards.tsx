import {
    CalendarCheck,
    Clock,
    Droplets,
    Moon,
    OctagonAlert,
    ShieldAlert,
    Waves,
    Zap,
} from 'lucide-react';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { useShowBristol } from '@/hooks/use-show-bristol';
import { formatNumber } from '@/lib/nutrition';
import type { TransitStatsSummary } from '@/types/transit';

const num = (value: number | null, unit = '', digits = 1) =>
    value === null ? '—' : `${formatNumber(value, digits)}${unit}`;

const spread = (mean: { avg: number | null; sd: number | null }) =>
    mean.sd === null ? undefined : `écart-type ${formatNumber(mean.sd, 1)}`;

export function StatsCards({ summary }: { summary: TransitStatsSummary }) {
    const [showBristol, setShowBristol] = useShowBristol();

    return (
        <div className="space-y-6">
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                    icon={CalendarCheck}
                    label="Jours suivis"
                    value={`${summary.tracked_days} / ${summary.window_days}`}
                    hint={`${summary.untracked_days} sans événement${
                        summary.excluded_days > 0
                            ? `, ${summary.excluded_days} exclu${summary.excluded_days > 1 ? 's' : ''}`
                            : ''
                    }`}
                    hintTone="muted"
                />
                <StatCard
                    icon={Droplets}
                    label="Mictions par jour"
                    value={num(summary.voids.avg)}
                    hint={spread(summary.voids)}
                    hintTone="muted"
                />
                <StatCard
                    icon={Moon}
                    label="Nycturies par jour"
                    value={num(summary.nocturias_avg)}
                    hintTone="muted"
                />
                <StatCard
                    icon={Zap}
                    label="Urgences marquées par jour"
                    value={num(summary.urgent_episodes_avg)}
                    hint="niveau 3 ou 4"
                    hintTone="muted"
                />
                <StatCard
                    icon={ShieldAlert}
                    label="Urgence moyenne"
                    value={num(summary.urgency_avg)}
                    hint="sur 4"
                    hintTone="muted"
                />
                <StatCard
                    icon={OctagonAlert}
                    label="Fuites par jour"
                    value={num(summary.leaks_avg)}
                    hintTone="muted"
                />
                <StatCard
                    icon={Clock}
                    label="Intervalle de jour"
                    value={num(summary.day_interval_min, ' min', 0)}
                    hint="entre deux mictions éveillées"
                    hintTone="muted"
                />
                <StatCard
                    icon={Clock}
                    label="Intervalle de nycturie"
                    value={num(summary.night_interval_min, ' min', 0)}
                    hint="entre deux mictions de nuit"
                    hintTone="muted"
                />
            </dl>

            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                    icon={Waves}
                    label="Selles par jour"
                    value={num(summary.stools.avg)}
                    hint={spread(summary.stools)}
                    hintTone="muted"
                />
                <StatCard
                    icon={Waves}
                    label="Avec urgence"
                    value={num(summary.urgent_share, ' %')}
                    hintTone="muted"
                />
                <StatCard
                    icon={Waves}
                    label="Avec douleur ou effort"
                    value={num(summary.pain_share, ' %')}
                    hintTone="muted"
                />
                <StatCard
                    icon={Waves}
                    label="Avec sang"
                    value={num(summary.blood_share, ' %')}
                    hintTone="muted"
                />
                {showBristol && (
                    <>
                        <StatCard
                            icon={Waves}
                            label="Bristol moyen"
                            value={num(summary.bristol_avg)}
                            hint="de 1 à 7"
                            hintTone="muted"
                        />
                        <StatCard
                            icon={Waves}
                            label="Selles normales"
                            value={num(summary.normal_share, ' %')}
                            hint="types 3 et 4"
                            hintTone="muted"
                        />
                    </>
                )}
            </dl>
            <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11"
                aria-pressed={showBristol}
                onClick={() => setShowBristol(!showBristol)}
            >
                {showBristol
                    ? 'Masquer l’échelle de Bristol'
                    : 'Afficher l’échelle de Bristol'}
            </Button>
        </div>
    );
}
