import { Link } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowUpToLine,
    Scale,
    Sigma,
    TrendingDown,
} from 'lucide-react';
import { StatCard } from '@/components/stat-card';
import { formatNumber } from '@/lib/nutrition';
import { longDay } from '@/lib/stats';
import { edit } from '@/routes/profile';
import type {
    BmiProps,
    WeightLatest,
    WeightSummaryProps,
} from '@/types/weight';

const kg = (value: number | null) =>
    value === null ? '—' : `${formatNumber(value, 1)} kg`;

const ageLabel = (days: number) =>
    days === 0 ? 'aujourd’hui' : days === 1 ? 'hier' : `il y a ${days} jours`;

export function WeightSummary({
    summary,
    latest,
}: {
    summary: WeightSummaryProps;
    latest: WeightLatest | null;
}) {
    const change = summary.change_kg;

    return (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatCard
                icon={Scale}
                label="Poids actuel"
                value={kg(latest?.weight_kg ?? null)}
                hint={latest ? ageLabel(latest.days_ago) : undefined}
                hintTone="muted"
            />
            <StatCard
                icon={TrendingDown}
                label="Variation sur la période"
                value={
                    change === null
                        ? '—'
                        : `${change > 0 ? '+' : ''}${formatNumber(change, 1)} kg`
                }
                hint={
                    change !== null && summary.first
                        ? `depuis le ${longDay(summary.first.date)}`
                        : 'Pas assez de pesées'
                }
                hintTone="muted"
            />
            <StatCard
                icon={Sigma}
                label="Moyenne"
                value={kg(summary.avg_kg)}
                hint={`${summary.count} pesée${summary.count > 1 ? 's' : ''}`}
                hintTone="muted"
            />
            <StatCard
                icon={ArrowDownToLine}
                label="Minimum"
                value={kg(summary.min?.weight_kg ?? null)}
                hint={summary.min ? longDay(summary.min.date) : undefined}
                hintTone="muted"
            />
            <StatCard
                icon={ArrowUpToLine}
                label="Maximum"
                value={kg(summary.max?.weight_kg ?? null)}
                hint={summary.max ? longDay(summary.max.date) : undefined}
                hintTone="muted"
            />
        </dl>
    );
}

const BMI_TONE: Record<BmiProps['category'], string> = {
    underweight: 'text-budget-near',
    normal: 'text-budget-under',
    overweight: 'text-budget-near',
    obese_1: 'text-budget-over',
    obese_2: 'text-budget-over',
    obese_3: 'text-budget-over',
};

export function BmiCard({
    bmi,
    heightCm,
}: {
    bmi: BmiProps | null;
    heightCm: number | null;
}) {
    return (
        <section
            aria-label="Indice de masse corporelle"
            className="rounded-xl border bg-card p-5 shadow-soft"
        >
            <p className="text-sm font-medium text-muted-foreground">
                IMC (dernière pesée)
            </p>
            {heightCm === null ? (
                <p className="mt-1 text-sm text-muted-foreground">
                    Renseignez votre taille pour calculer votre IMC.{' '}
                    <Link
                        href={edit()}
                        className="font-medium text-primary underline underline-offset-4"
                    >
                        Ouvrir le profil
                    </Link>
                </p>
            ) : bmi === null ? (
                <p className="mt-1 text-sm text-muted-foreground">
                    Ajoutez une pesée pour calculer votre IMC.
                </p>
            ) : (
                <>
                    <p className="mt-1 font-heading text-4xl font-extrabold tabular-nums">
                        {formatNumber(bmi.value, 1)}
                        <span className="ml-1 text-base font-normal text-muted-foreground">
                            kg/m²
                        </span>
                    </p>
                    <p
                        className={`text-sm font-semibold ${BMI_TONE[bmi.category]}`}
                    >
                        {bmi.label}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Taille : {heightCm} cm. Indicateur indicatif, pas un
                        avis médical.
                    </p>
                </>
            )}
        </section>
    );
}
