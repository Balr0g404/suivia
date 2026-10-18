import {
    Apple,
    ChartColumn,
    Droplets,
    NotebookPen,
    Pill,
    Sun,
    Scale,
    Target,
    UserCog,
} from 'lucide-react';
import { dashboard } from '@/routes';
import { index as adminUsersIndex } from '@/routes/admin/users';
import { index as budgetIndex } from '@/routes/budget';
import { index as foodsIndex } from '@/routes/foods';
import { show as journalShow } from '@/routes/journal';
import { index as statsIndex } from '@/routes/stats';
import { manage as treatmentsManage } from '@/routes/treatments';
import { show as transitShow } from '@/routes/transit';
import { index as weightIndex } from '@/routes/weight';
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
                {
                    title: 'Budget et objectifs',
                    href: budgetIndex(),
                    icon: Target,
                },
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
                {
                    title: 'Traitements',
                    href: treatmentsManage(),
                    icon: Pill,
                },
                { title: 'Poids', href: weightIndex(), icon: Scale },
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
