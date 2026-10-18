import { Link } from '@inertiajs/react';
import { formatNumber } from '@/lib/nutrition';
import { index as budgetIndex } from '@/routes/budget';
import type { BudgetSummary } from '@/types/journal';

const STROKE = 14;

const STROKE_CLASS: Record<BudgetSummary['status'], string> = {
    none: 'stroke-muted-foreground/40',
    under: 'stroke-budget-under',
    near: 'stroke-budget-near',
    over: 'stroke-budget-over',
};

/** Dash offset for a ring filled to `ratio` (clamped to 0..1; null = empty). */
export function ringOffset(
    ratio: number | null,
    circumference: number,
): number {
    const filled = ratio === null ? 0 : Math.min(1, Math.max(0, ratio));

    return circumference * (1 - filled);
}

export function budgetLabel(budget: BudgetSummary): string {
    if (budget.kcal === null || budget.remaining === null) {
        return `${formatNumber(budget.consumed)} kcal consommées, aucun budget défini`;
    }

    const state =
        budget.remaining >= 0
            ? `il reste ${formatNumber(budget.remaining)} kcal`
            : `dépassement de ${formatNumber(-budget.remaining)} kcal`;

    return `${formatNumber(budget.consumed)} kcal consommées sur ${formatNumber(budget.kcal)}, ${state}`;
}

export function BudgetRing({
    budget,
    size = 176,
    bare = false,
}: {
    budget: BudgetSummary;
    size?: number;
    /** Without its own card, to sit inside another one. */
    bare?: boolean;
}) {
    const radius = (size - STROKE) / 2;
    const circumference = 2 * Math.PI * radius;
    const percent =
        budget.ratio === null ? null : Math.round(budget.ratio * 100);

    return (
        <section
            aria-label="Budget calorique"
            className={`flex min-w-0 items-center gap-4 ${bare ? '' : 'rounded-xl border bg-card p-3 shadow-soft'}`}
        >
            <div
                role="img"
                aria-label={budgetLabel(budget)}
                className="relative shrink-0"
                style={{ width: size, height: size }}
            >
                <svg
                    width={size}
                    height={size}
                    viewBox={`0 0 ${size} ${size}`}
                    className="-rotate-90"
                    aria-hidden
                >
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        strokeWidth={STROKE}
                        className="stroke-muted"
                    />
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        strokeWidth={STROKE}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={ringOffset(
                            budget.ratio,
                            circumference,
                        )}
                        className={`${STROKE_CLASS[budget.status]} transition-[stroke-dashoffset] duration-500`}
                    />
                </svg>
                <div
                    aria-hidden
                    className="absolute inset-0 flex flex-col items-center justify-center"
                >
                    <span className="font-heading text-2xl font-extrabold tabular-nums">
                        {formatNumber(budget.consumed)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {budget.kcal === null
                            ? 'kcal'
                            : `/ ${formatNumber(budget.kcal)} kcal`}
                    </span>
                </div>
            </div>
            <p className="min-w-0 text-sm [overflow-wrap:anywhere] text-muted-foreground">
                {budget.remaining === null ? (
                    <Link
                        href={budgetIndex()}
                        className="font-medium text-primary underline underline-offset-4"
                    >
                        Définir un budget
                    </Link>
                ) : budget.remaining >= 0 ? (
                    `Reste ${formatNumber(budget.remaining)} kcal`
                ) : (
                    `Dépassement de ${formatNumber(-budget.remaining)} kcal`
                )}
                {percent !== null && ` · ${percent} %`}
            </p>
        </section>
    );
}
