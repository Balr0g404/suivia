import { Link } from '@inertiajs/react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { show, stats } from '@/routes/transit';
import { index as interventionsIndex } from '@/routes/transit/interventions';

const TABS = [
    { id: 'journal', title: 'Journal', href: show },
    { id: 'interventions', title: 'Interventions', href: interventionsIndex },
    { id: 'stats', title: 'Statistiques', href: stats },
] as const;

function activeTab(path: string): string {
    if (path.startsWith('/transit/interventions')) {
        return 'interventions';
    }

    if (path.startsWith('/transit/stats')) {
        return 'stats';
    }

    return 'journal';
}

export function TransitTabs() {
    const { currentUrl } = useCurrentUrl();
    const active = activeTab(currentUrl.split('?')[0]);

    return (
        <nav
            aria-label="Sections du suivi transit"
            className="flex gap-1 overflow-x-auto rounded-lg bg-muted p-1"
        >
            {TABS.map((tab) => (
                <Link
                    key={tab.id}
                    href={tab.href()}
                    aria-current={active === tab.id ? 'page' : undefined}
                    className={cn(
                        'flex-1 rounded-md px-3 py-1.5 text-center text-sm font-medium whitespace-nowrap',
                        active === tab.id
                            ? 'bg-background text-foreground shadow-soft'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    {tab.title}
                </Link>
            ))}
        </nav>
    );
}
