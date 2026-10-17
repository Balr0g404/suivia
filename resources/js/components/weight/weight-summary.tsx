import { Link } from '@inertiajs/react';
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

export function WeightLatestSummary({
    summary,
    latest,
}: {
    summary: WeightSummaryProps;
    latest: WeightLatest | null;
}) {
    const change = summary.change_kg;
    return (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <div>
                <p className="text-[10px] font-medium tracking-[0.16em] text-muted-foreground">
                    DERNIÈRE PESÉE
                </p>
                <p className="mt-1 font-heading text-5xl leading-tight font-extrabold tracking-tighter tabular-nums">
                    {latest ? formatNumber(latest.weight_kg, 1) : '—'}
                    <span className="ml-1 font-sans text-base font-normal tracking-normal text-muted-foreground">
                        kg
                    </span>
                </p>
                <p className="text-xs text-muted-foreground">
                    {latest
                        ? `${longDay(latest.date)} · ${ageLabel(latest.days_ago)}`
                        : 'Aucune pesée enregistrée'}
                </p>
            </div>
            <p className="pb-1 text-sm tabular-nums">
                {change === null
                    ? '—'
                    : `${change > 0 ? '+' : ''}${formatNumber(change, 1)} kg`}
                <span className="mt-1 block text-xs text-muted-foreground">
                    {change === null
                        ? 'Pas assez de pesées sur la période'
                        : 'sur la période sélectionnée'}
                </span>
            </p>
        </div>
    );
}

export function WeightSummary({ summary }: { summary: WeightSummaryProps }) {
    return (
        <dl className="grid grid-cols-2 gap-x-5 gap-y-3 border-b pb-5 text-xs sm:grid-cols-4">
            {[
                ['Moyenne', kg(summary.avg_kg)],
                ['Minimum', kg(summary.min?.weight_kg ?? null)],
                ['Maximum', kg(summary.max?.weight_kg ?? null)],
                ['Pesées', String(summary.count)],
            ].map(([label, value]) => (
                <div key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="mt-1 font-medium tabular-nums">{value}</dd>
                </div>
            ))}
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
            className="border-t pt-5 xl:border-t-0"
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
