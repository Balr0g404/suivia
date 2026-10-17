import { Form, Head, router } from '@inertiajs/react';
import { Target, Trash2 } from 'lucide-react';
import { useState } from 'react';
import BudgetController from '@/actions/App/Http/Controllers/BudgetController';
import { NutrientGoalsForm } from '@/components/budget/nutrient-goals-form';
import type { NutrientGoalRow } from '@/components/budget/nutrient-goals-form';
import { EmptyState } from '@/components/empty-state';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatNumber } from '@/lib/nutrition';
import { index } from '@/routes/budget';

type BudgetRow = {
    id: number;
    daily_kcal: number;
    effective_from: string;
    is_current: boolean;
    is_planned: boolean;
};

type Props = {
    today: string;
    current_kcal: number | null;
    budgets: BudgetRow[];
    nutrient_goals: NutrientGoalRow[];
};

const longDate = (iso: string) =>
    new Intl.DateTimeFormat('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(`${iso}T00:00:00Z`));

export default function BudgetIndex({
    today,
    current_kcal,
    budgets,
    nutrient_goals,
}: Props) {
    const [open, setOpen] = useState(false);
    const current = budgets.find((budget) => budget.is_current);

    return (
        <>
            <Head title="Budget et objectifs" />

            <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Budget et objectifs"
                    description="Votre budget calorique quotidien, avec son historique, et vos objectifs nutritionnels."
                    actions={
                        <Button
                            className="min-h-11"
                            onClick={() => setOpen(true)}
                        >
                            {current_kcal === null
                                ? 'Définir mon budget'
                                : 'Modifier mon budget'}
                        </Button>
                    }
                />

                <section
                    aria-label="Budget actuel"
                    className="rounded-xl border bg-card p-5 shadow-soft"
                >
                    <p className="text-sm font-medium text-muted-foreground">
                        Budget actuel
                    </p>
                    {current_kcal === null ? (
                        <p className="mt-1 text-sm text-muted-foreground">
                            Aucun budget n’est défini pour aujourd’hui.
                            Ajoutez-en un pour suivre votre progression.
                        </p>
                    ) : (
                        <>
                            <p className="mt-1 font-heading text-4xl font-extrabold tabular-nums">
                                {formatNumber(current_kcal)}
                                <span className="ml-1 text-base font-normal text-muted-foreground">
                                    kcal / jour
                                </span>
                            </p>
                            {current && (
                                <p className="text-xs text-muted-foreground">
                                    depuis le {longDate(current.effective_from)}
                                </p>
                            )}
                        </>
                    )}
                </section>

                <section aria-label="Historique des budgets">
                    <h2 className="mb-2 px-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                        Historique
                    </h2>
                    {budgets.length === 0 ? (
                        <EmptyState
                            icon={Target}
                            title="Aucun budget"
                            description="Définissez un budget calorique quotidien : le Journal comparera vos repas à cet objectif."
                            action={
                                <Button
                                    className="min-h-11"
                                    onClick={() => setOpen(true)}
                                >
                                    Définir mon budget
                                </Button>
                            }
                        />
                    ) : (
                        <ul className="divide-y rounded-xl border bg-card shadow-soft">
                            {budgets.map((budget) => (
                                <li
                                    key={budget.id}
                                    className="flex items-center gap-3 p-4"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="flex flex-wrap items-center gap-2 font-heading font-bold tabular-nums">
                                            {formatNumber(budget.daily_kcal)}{' '}
                                            kcal
                                            {budget.is_current && (
                                                <Badge>Actuel</Badge>
                                            )}
                                            {budget.is_planned && (
                                                <Badge variant="outline">
                                                    Planifié
                                                </Badge>
                                            )}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            à partir du{' '}
                                            {longDate(budget.effective_from)}
                                        </p>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-11 shrink-0"
                                        aria-label={`Supprimer le budget de ${formatNumber(budget.daily_kcal)} kcal`}
                                        onClick={() => {
                                            if (
                                                window.confirm(
                                                    `Supprimer le budget de ${formatNumber(budget.daily_kcal)} kcal ?`,
                                                )
                                            ) {
                                                router.delete(
                                                    BudgetController.destroy.url(
                                                        budget.id,
                                                    ),
                                                    {
                                                        preserveScroll: true,
                                                    },
                                                );
                                            }
                                        }}
                                    >
                                        <Trash2 />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <NutrientGoalsForm rows={nutrient_goals} />
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Définir mon budget</DialogTitle>
                        <DialogDescription>
                            Le budget s'applique à partir de la date choisie. Un
                            budget existant à cette date sera remplacé.
                        </DialogDescription>
                    </DialogHeader>
                    <Form
                        {...BudgetController.store.form()}
                        resetOnSuccess={['daily_kcal']}
                        onSuccess={() => setOpen(false)}
                        className="mt-3 space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="daily_kcal">
                                        Calories par jour
                                    </Label>
                                    <Input
                                        id="daily_kcal"
                                        name="daily_kcal"
                                        type="number"
                                        inputMode="numeric"
                                        min={500}
                                        max={6000}
                                        step={1}
                                        required
                                        placeholder="2000"
                                        defaultValue={current_kcal ?? ''}
                                        className="tabular-nums"
                                    />
                                    <InputError message={errors.daily_kcal} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="effective_from">
                                        À partir du
                                    </Label>
                                    <Input
                                        id="effective_from"
                                        name="effective_from"
                                        type="date"
                                        defaultValue={today}
                                        required
                                    />
                                    <InputError
                                        message={errors.effective_from}
                                    />
                                </div>
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="min-h-11 w-full"
                                >
                                    Enregistrer
                                </Button>
                            </>
                        )}
                    </Form>
                </DialogContent>
            </Dialog>
        </>
    );
}

BudgetIndex.layout = {
    breadcrumbs: [{ title: 'Budget et objectifs', href: index() }],
};
