import { Droplets, Pill, Scale, Utensils, Waves } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ModuleKey } from '@/lib/modules';
import type { QuickAddKind } from '@/lib/quick-add';
import { show as journalShow } from '@/routes/journal';
import { show as transitShow } from '@/routes/transit';
import { show as treatmentsShow } from '@/routes/treatments';
import { index as weightIndex } from '@/routes/weight';

export type Shortcut = {
    id: string;
    module: ModuleKey;
    /** Small lead-in, e.g. "Ajouter un". */
    prefix: string;
    title: string;
    icon: LucideIcon;
    tone: string;
    href: () => { url: string };
    quickAdd?: QuickAddKind;
};

export const SHORTCUTS: Shortcut[] = [
    {
        id: 'meal',
        module: 'journal',
        prefix: 'Ajouter un',
        title: 'Repas',
        icon: Utensils,
        tone: 'text-rose-500',
        href: () => journalShow(),
        quickAdd: 'meal',
    },
    {
        id: 'void',
        module: 'transit',
        prefix: 'Noter une',
        title: 'Miction',
        icon: Droplets,
        tone: 'text-sky-500',
        href: () => transitShow(),
        quickAdd: 'void',
    },
    {
        id: 'stool',
        module: 'transit',
        prefix: 'Noter une',
        title: 'Selle',
        icon: Waves,
        tone: 'text-amber-600',
        href: () => transitShow(),
        quickAdd: 'stool',
    },
    {
        id: 'weight',
        module: 'weight',
        prefix: 'Noter mon',
        title: 'Poids',
        icon: Scale,
        tone: 'text-emerald-500',
        href: () => weightIndex(),
    },
    {
        id: 'treatment',
        module: 'treatments',
        prefix: 'Voir mes',
        title: 'Prises',
        icon: Pill,
        tone: 'text-violet-500',
        href: () => treatmentsShow(),
    },
];
