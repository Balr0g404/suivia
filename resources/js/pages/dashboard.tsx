import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Figure } from '@/components/figure';
import { budgetLabel } from '@/components/journal/budget-ring';
import { Page } from '@/components/page';
import { PageHeader } from '@/components/page-header';
import { ProgressBar } from '@/components/progress-bar';
import { QuickAddLink } from '@/components/quick-add-link';
import { Row, RowList } from '@/components/row-list';
import { Button } from '@/components/ui/button';
import { budgetRow, dosesRow, weightRow } from '@/lib/dashboard';
import { useModules } from '@/lib/modules';
import type { ModuleKey } from '@/lib/modules';
import { SHORTCUTS } from '@/lib/shortcuts';
import { dashboard } from '@/routes';
import { index as budgetIndex } from '@/routes/budget';
import { show as journalShow } from '@/routes/journal';
import { edit as editModules } from '@/routes/settings/modules';
import { show as transitShow } from '@/routes/transit';
import { show as treatmentsShow } from '@/routes/treatments';
import { index as weightIndex } from '@/routes/weight';
import type { Auth } from '@/types';
import type { BudgetSummary } from '@/types/journal';
import type { TransitSummary } from '@/types/transit';
import type { DoseSummary } from '@/types/treatments';
import type { WeightLatest } from '@/types/weight';

type Props = {
    today: string;
    budget: BudgetSummary | null;
    transit: TransitSummary | null;
    treatments: DoseSummary | null;
    weight: (WeightLatest & { delta_kg: number | null }) | null;
};

/** The trackers of the page, in order; the first one shown gets the filled button. */
const TRACKERS: ModuleKey[] = ['journal', 'transit', 'treatments', 'weight'];

const longDate = (iso: string) =>
    new Intl.DateTimeFormat('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
    }).format(new Date(`${iso}T00:00:00Z`));

const count = (value: number, singular: string) =>
    `${singular}${value > 1 ? 's' : ''}`;

function TrackerLabel({
    href,
    children,
}: {
    href: { url: string };
    children: ReactNode;
}) {
    return (
        <h2 className="text-lg font-bold">
            <Link
                href={href.url}
                prefetch
                className="underline-offset-4 hover:underline [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center"
            >
                {children}
            </Link>
        </h2>
    );
}

function ShortcutButton({
    id,
    primary = false,
    children,
}: {
    id: string;
    primary?: boolean;
    children: ReactNode;
}) {
    const shortcut = SHORTCUTS.find((item) => item.id === id);

    if (!shortcut) {
        return null;
    }

    return (
        <Button asChild variant={primary ? 'default' : 'outline'}>
            <QuickAddLink shortcut={shortcut}>{children}</QuickAddLink>
        </Button>
    );
}

export default function Dashboard({
    today,
    budget,
    transit,
    treatments,
    weight,
}: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const { has } = useModules();
    const firstName = auth.user.name.trim().split(/\s+/)[0];
    const first = TRACKERS.find((module) => has(module));
    const doses = treatments && dosesRow(treatments);

    return (
        <>
            <Head title="Accueil" />

            <Page>
                <PageHeader
                    title={`Bonjour ${firstName}`}
                    description={longDate(today)}
                />

                {first === undefined ? (
                    <p className="text-sm text-muted-foreground">
                        Aucun module n’est activé.{' '}
                        <Link
                            href={editModules()}
                            className="font-medium text-primary underline underline-offset-4"
                        >
                            Choisir mes modules
                        </Link>
                    </p>
                ) : (
                    <RowList label="Mon carnet">
                        {budget && (
                            <Row
                                label={
                                    <TrackerLabel href={journalShow()}>
                                        Alimentation
                                    </TrackerLabel>
                                }
                                actions={
                                    <ShortcutButton id="meal" primary>
                                        Ajouter un repas
                                    </ShortcutButton>
                                }
                            >
                                <Figure {...budgetRow(budget)} />
                                {budget.ratio === null ? (
                                    <Link
                                        href={budgetIndex()}
                                        className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
                                    >
                                        Définir un budget
                                    </Link>
                                ) : (
                                    <ProgressBar
                                        value={budget.ratio * 100}
                                        label="Budget calorique"
                                        valueText={budgetLabel(budget)}
                                        tone={
                                            budget.status === 'over' ||
                                            budget.status === 'near'
                                                ? budget.status
                                                : 'default'
                                        }
                                        className="mt-2 md:max-w-sm"
                                    />
                                )}
                            </Row>
                        )}

                        {transit && (
                            <Row
                                label={
                                    <TrackerLabel href={transitShow()}>
                                        Transit
                                    </TrackerLabel>
                                }
                                actions={
                                    <>
                                        <ShortcutButton
                                            id="void"
                                            primary={first === 'transit'}
                                        >
                                            <span className="sr-only">
                                                Noter une{' '}
                                            </span>
                                            Miction
                                        </ShortcutButton>
                                        <ShortcutButton id="stool">
                                            <span className="sr-only">
                                                Noter une{' '}
                                            </span>
                                            Selle
                                        </ShortcutButton>
                                    </>
                                }
                            >
                                <div className="flex flex-wrap gap-x-6 gap-y-1">
                                    <Figure
                                        value={String(transit.voids)}
                                        unit={count(transit.voids, 'miction')}
                                    />
                                    <Figure
                                        value={String(transit.nocturias)}
                                        unit="de nuit"
                                    />
                                    <Figure
                                        value={String(transit.stools)}
                                        unit={count(transit.stools, 'selle')}
                                    />
                                </div>
                            </Row>
                        )}

                        {treatments && (
                            <Row
                                label={
                                    <TrackerLabel href={treatmentsShow()}>
                                        Traitements
                                    </TrackerLabel>
                                }
                                actions={
                                    <ShortcutButton
                                        id="treatment"
                                        primary={first === 'treatments'}
                                    >
                                        Voir les prises
                                    </ShortcutButton>
                                }
                            >
                                {doses ? (
                                    <Figure {...doses} />
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        Aucune prise prévue aujourd’hui
                                    </p>
                                )}
                            </Row>
                        )}

                        {has('weight') && (
                            <Row
                                label={
                                    <TrackerLabel href={weightIndex()}>
                                        Poids
                                    </TrackerLabel>
                                }
                                actions={
                                    <ShortcutButton
                                        id="weight"
                                        primary={first === 'weight'}
                                    >
                                        Noter mon poids
                                    </ShortcutButton>
                                }
                            >
                                {weight ? (
                                    <Figure {...weightRow(weight)} />
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        Aucune pesée
                                    </p>
                                )}
                            </Row>
                        )}
                    </RowList>
                )}
            </Page>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Accueil', href: dashboard() }],
};
