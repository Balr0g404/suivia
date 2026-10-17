import { Form, Head, router } from '@inertiajs/react';
import { Target, Trash2 } from 'lucide-react';
import BudgetController from '@/actions/App/Http/Controllers/BudgetController';
import { EmptyState } from '@/components/empty-state';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
};

const longDate = (iso: string) =>
    new Intl.DateTimeFormat('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(`${iso}T00:00:00Z`));

export default function BudgetIndex({ today, current_kcal, budgets }: Props) {
    const current = budgets.find((budget) => budget.is_current);

    return (
        <>
            <Head title="Budget" />

            <div className="space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Budget"
                    description="Votre objectif calorique quotidien, avec son historique."
                />

                <div className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:items-start lg:gap-8">
                    <div className="space-y-4">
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
                                            depuis le{' '}
                                            {longDate(current.effective_from)}
                                        </p>
                                    )}
                                </>
                            )}
                        </section>

                        <section
                            aria-label="Nouveau budget"
                            className="rounded-xl border bg-card p-5 shadow-soft"
                        >
                            <h2 className="font-heading text-lg font-bold">
                                Nouveau budget
                            </h2>
                            <Form
                                {...BudgetController.store.form()}
                                resetOnSuccess={['daily_kcal']}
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
                                                className="tabular-nums"
                                            />
                                            <InputError
                                                message={errors.daily_kcal}
                                            />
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
                                            className="w-full"
                                        >
                                            Enregistrer
                                        </Button>
                                    </>
                                )}
                            </Form>
                        </section>
                    </div>

                    <section aria-label="Historique des budgets">
                        <h2 className="mb-2 px-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                            Historique
                        </h2>
                        {budgets.length === 0 ? (
                            <EmptyState
                                icon={Target}
                                title="Aucun budget"
                                description="Définissez un budget calorique quotidien : le Journal comparera vos repas à cet objectif."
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
                                                {formatNumber(
                                                    budget.daily_kcal,
                                                )}{' '}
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
                                                {longDate(
                                                    budget.effective_from,
                                                )}
                                            </p>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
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
                </div>
            </div>
        </>
    );
}

BudgetIndex.layout = {
    breadcrumbs: [{ title: 'Budget', href: index() }],
};
