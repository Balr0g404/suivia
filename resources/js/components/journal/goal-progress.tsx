import { formatNumber } from '@/lib/nutrition';
import type { GoalProgress } from '@/types/journal';

const TYPE_LABEL = { max: 'plafond', min: 'minimum', target: 'cible' } as const;

function status(goal: GoalProgress): string {
    switch (goal.state) {
        case 'over':
            return goal.type === 'max'
                ? 'Plafond dépassé'
                : 'Au-dessus de la cible';
        case 'reached':
            return 'Objectif atteint';
        case 'near':
            return goal.type === 'max' ? 'Proche du plafond' : 'Dans la cible';
        case 'under':
            return goal.type === 'min' ? 'Pas encore atteint' : 'Sous la cible';
        default:
            return 'Données incomplètes';
    }
}

export function GoalProgressList({ goals }: { goals: GoalProgress[] }) {
    if (goals.length === 0) {
        return null;
    }

    return (
        <section
            aria-label="Objectifs nutritionnels"
            className="border-b pb-6"
            data-test="goal-progress"
        >
            <h2 className="mb-3 text-base font-semibold">Objectifs du jour</h2>
            <ul className="grid gap-4 sm:grid-cols-2">
                {goals.map((goal) => {
                    const width = Math.min(100, (goal.ratio ?? 0) * 100);

                    return (
                        <li key={goal.nutrient} className="min-w-0">
                            <div className="flex items-baseline justify-between gap-2 text-sm">
                                <span className="font-medium">
                                    {goal.label}{' '}
                                    <span className="text-xs font-normal text-muted-foreground">
                                        ({TYPE_LABEL[goal.type]})
                                    </span>
                                </span>
                                <span className="tabular-nums">
                                    {goal.total_g === null
                                        ? '—'
                                        : formatNumber(goal.total_g, 1)}{' '}
                                    / {formatNumber(goal.goal_g, 1)} g
                                </span>
                            </div>
                            <div
                                role="progressbar"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={Math.round(width)}
                                aria-label={goal.label}
                                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
                            >
                                <div
                                    className={`h-full rounded-full ${goal.state === 'over' && goal.type === 'max' ? 'bg-budget-over' : 'bg-primary'}`}
                                    style={{ width: `${width}%` }}
                                />
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {status(goal)}
                                {goal.partial && ' · valeurs partielles'}
                            </p>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
