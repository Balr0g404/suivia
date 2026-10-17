import {
    Apple,
    ChartColumn,
    Droplets,
    NotebookPen,
    Sun,
    Target,
    UserCog,
} from 'lucide-react';
import { dashboard } from '@/routes';
import { index as adminUsersIndex } from '@/routes/admin/users';
import { index as budgetIndex } from '@/routes/budget';
import { index as foodsIndex } from '@/routes/foods';
import { show as journalShow } from '@/routes/journal';
import { index as statsIndex } from '@/routes/stats';
import { show as transitShow } from '@/routes/transit';
import type { NavGroup } from '@/types';

export function navGroups(isAdmin: boolean): NavGroup[] {
    const groups: NavGroup[] = [
        {
            label: null,
            items: [{ title: 'Aujourd’hui', href: dashboard(), icon: Sun }],
        },
        {
            label: 'Alimentation',
            items: [
                { title: 'Journal', href: journalShow(), icon: NotebookPen },
                { title: 'Aliments', href: foodsIndex(), icon: Apple },
                { title: 'Budget', href: budgetIndex(), icon: Target },
                {
                    title: 'Statistiques',
                    href: statsIndex(),
                    icon: ChartColumn,
                },
            ],
        },
        {
            label: 'Santé',
            items: [
                { title: 'Suivi transit', href: transitShow(), icon: Droplets },
            ],
        },
    ];

    if (isAdmin) {
        groups.push({
            label: 'Administration',
            items: [
                {
                    title: 'Utilisateurs',
                    href: adminUsersIndex(),
                    icon: UserCog,
                },
            ],
        });
    }

    return groups;
}
