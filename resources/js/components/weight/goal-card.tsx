import { Form, router } from '@inertiajs/react';
import { Target } from 'lucide-react';
import WeightController from '@/actions/App/Http/Controllers/WeightController';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatNumber } from '@/lib/nutrition';
import { longDay } from '@/lib/stats';
import type { WeightGoalProps } from '@/types/weight';

function GoalForm({
    today,
    hasWeighing,
}: {
    today: string;
    hasWeighing: boolean;
}) {
    const tomorrow = new Date(`${today}T00:00:00Z`);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

    return (
        <Form
            {...WeightController.storeGoal.form()}
            options={{ preserveScroll: true }}
            resetOnSuccess
            className="mt-3 space-y-4"
        >
            {({ processing, errors }) => (
                <>
                    {!hasWeighing && (
                        <p className="text-sm text-muted-foreground">
                            Ajoutez d’abord une pesée : elle sert de point de
                            départ.
                        </p>
                    )}
                    <div className="grid gap-2">
                        <Label htmlFor="target_weight_kg">
                            Poids cible (kg)
                        </Label>
                        <Input
                            id="target_weight_kg"
                            name="target_weight_kg"
                            type="number"
                            inputMode="decimal"
                            min={20}
                            max={400}
                            step={0.1}
                            required
                            className="tabular-nums"
                        />
                        <InputError message={errors.target_weight_kg} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="target_date">
                            Date cible (facultative)
                        </Label>
                        <Input
                            id="target_date"
                            name="target_date"
                            type="date"
                            min={tomorrow.toISOString().slice(0, 10)}
                            className="tabular-nums"
                        />
                        <InputError message={errors.target_date} />
                    </div>
                    <Button
                        type="submit"
                        disabled={processing}
                        className="w-full"
                    >
                        Définir l’objectif
                    </Button>
                </>
            )}
        </Form>
    );
}

export function GoalCard({
    goal,
    today,
    hasWeighing,
}: {
    goal: WeightGoalProps | null;
    today: string;
    hasWeighing: boolean;
}) {
    return (
        <section
            aria-label="Objectif de poids"
            className="rounded-xl border bg-card p-5 shadow-soft"
        >
            <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
                    <Target className="size-5" aria-hidden /> Objectif
                </h2>
                {goal?.achieved && <Badge>Atteint</Badge>}
            </div>

            {goal === null ? (
                <>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Fixez un poids cible pour suivre votre progression.
                    </p>
                    <GoalForm today={today} hasWeighing={hasWeighing} />
                </>
            ) : (
                <div className="mt-3 space-y-3">
                    <p className="font-heading text-3xl font-extrabold tabular-nums">
                        {formatNumber(goal.target_kg, 1)}
                        <span className="ml-1 text-base font-normal text-muted-foreground">
                            kg · {goal.direction === 'loss' ? 'perte' : 'prise'}
                        </span>
                    </p>
                    <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={goal.progress_percent}
                        aria-label="Progression vers l’objectif"
                        className="h-3 overflow-hidden rounded-full bg-muted"
                    >
                        <div
                            className="h-full bg-budget-under transition-all"
                            style={{ width: `${goal.progress_percent}%` }}
                        />
                    </div>
                    <p className="text-sm tabular-nums">
                        {goal.progress_percent} % ·{' '}
                        {goal.achieved
                            ? 'objectif atteint'
                            : `reste ${formatNumber(goal.remaining_kg, 1)} kg`}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                        Départ : {formatNumber(goal.start_kg, 1)} kg le{' '}
                        {longDay(goal.start_date)}. Actuel :{' '}
                        {formatNumber(goal.current_kg, 1)} kg.
                    </p>
                    {goal.target_date && (
                        <p className="text-xs text-muted-foreground">
                            Échéance : {longDay(goal.target_date)}
                            {goal.overdue && !goal.achieved
                                ? ' — échéance dépassée'
                                : goal.days_left !== null && !goal.achieved
                                  ? ` (${goal.days_left} jour${goal.days_left > 1 ? 's' : ''})`
                                  : ''}
                            {goal.required_pace_kg_per_week !== null &&
                                ` · rythme requis ${formatNumber(goal.required_pace_kg_per_week, 2)} kg/semaine`}
                        </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                if (
                                    window.confirm(
                                        'Abandonner cet objectif ? Vos pesées sont conservées.',
                                    )
                                ) {
                                    router.delete(
                                        WeightController.destroyGoal.url(),
                                        { preserveScroll: true },
                                    );
                                }
                            }}
                        >
                            Abandonner
                        </Button>
                    </div>
                    <details className="text-sm">
                        <summary className="cursor-pointer font-medium">
                            Définir un nouvel objectif
                        </summary>
                        <GoalForm today={today} hasWeighing />
                    </details>
                </div>
            )}
        </section>
    );
}
