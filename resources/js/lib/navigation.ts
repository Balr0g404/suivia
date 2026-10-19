import {
    Apple,
    ClipboardList,
    ChartColumn,
    Droplets,
    NotebookPen,
    Pill,
    Sun,
    Scale,
    Target,
    UserCog,
} from 'lucide-react';
import type { ModuleKey } from '@/lib/modules';
import { dashboard } from '@/routes';
import { index as adminUsersIndex } from '@/routes/admin/users';
import { show as bilanShow } from '@/routes/bilan';
import { index as budgetIndex } from '@/routes/budget';
import { index as foodsIndex } from '@/routes/foods';
import { show as journalShow } from '@/routes/journal';
import { index as statsIndex } from '@/routes/stats';
import { show as treatmentsShow } from '@/routes/treatments';
import { show as transitShow } from '@/routes/transit';
import { index as weightIndex } from '@/routes/weight';
import type { NavGroup, NavItem } from '@/types';

type ModuleNavItem = NavItem & { module?: ModuleKey };

/** Every page of the app, in sidebar order; `module` ties it to a switchable module. */
const NAV: { label: string | null; items: ModuleNavItem[] }[] = [
    {
        label: null,
        items: [{ title: 'Accueil', href: dashboard(), icon: Sun }],
    },
    {
        label: 'Alimentation',
        items: [
            {
                title: 'Journal',
                href: journalShow(),
                icon: NotebookPen,
                module: 'journal',
            },
            {
                title: 'Aliments',
                href: foodsIndex(),
                icon: Apple,
                module: 'journal',
            },
            {
                title: 'Budget et objectifs',
                href: budgetIndex(),
                icon: Target,
                module: 'journal',
            },
            {
                title: 'Statistiques',
                href: statsIndex(),
                icon: ChartColumn,
                module: 'journal',
            },
        ],
    },
    {
        label: 'Santé',
        items: [
            {
                title: 'Suivi transit',
                href: transitShow(),
                icon: Droplets,
                module: 'transit',
            },
            {
                title: 'Traitements',
                href: treatmentsShow(),
                icon: Pill,
                module: 'treatments',
            },
            {
                title: 'Poids',
                href: weightIndex(),
                icon: Scale,
                module: 'weight',
            },
            {
                title: 'Bilan',
                href: bilanShow(),
                icon: ClipboardList,
                module: 'bilan',
            },
        ],
    },
];

const ADMIN_ITEM: NavItem = {
    title: 'Utilisateurs',
    href: adminUsersIndex(),
    icon: UserCog,
};

/** Pages the user can reach, flattened, in the order they should appear as tabs. */
const TAB_ORDER = [
    'Accueil',
    'Journal',
    'Suivi transit',
    'Traitements',
    'Poids',
    'Statistiques',
];

export function navGroups(isAdmin: boolean, modules: ModuleKey[]): NavGroup[] {
    const groups: NavGroup[] = NAV.map((group) => ({
        label: group.label,
        items: group.items
            .filter((item) => !item.module || modules.includes(item.module))
            .map(({ module: _module, ...item }) => item),
    })).filter((group) => group.items.length > 0);

    if (isAdmin) {
        groups.push({ label: 'Administration', items: [ADMIN_ITEM] });
    }

    return groups;
}

/** Splits the reachable pages into the bottom-bar tabs and the "Menu" overflow. */
export function mobileNav(
    modules: ModuleKey[],
    tabCount = 3,
): { tabs: NavItem[]; more: NavItem[] } {
    const items = navGroups(false, modules).flatMap((group) => group.items);
    const rank = (item: NavItem) => {
        const index = TAB_ORDER.indexOf(item.title);

        return index === -1 ? TAB_ORDER.length : index;
    };
    const tabs = [...items]
        .sort((a, b) => rank(a) - rank(b))
        .slice(0, tabCount);

    return {
        tabs: items.filter((item) => tabs.includes(item)),
        more: items.filter((item) => !tabs.includes(item)),
    };
}
