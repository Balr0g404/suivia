import { Link, router, usePage } from '@inertiajs/react';
import {
    Apple,
    ChartColumn,
    Droplets,
    LogOut,
    Menu,
    Moon,
    NotebookPen,
    Pill,
    Settings,
    Sun,
    Scale,
    Target,
    UserCog,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { useAppearance } from '@/hooks/use-appearance';
import { useIsMobile } from '@/hooks/use-mobile';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { dashboard, logout } from '@/routes';
import { index as adminUsersIndex } from '@/routes/admin/users';
import { index as budgetIndex } from '@/routes/budget';
import { index as foodsIndex } from '@/routes/foods';
import { show as journalShow } from '@/routes/journal';
import { index as statsIndex } from '@/routes/stats';
import { edit as editProfile } from '@/routes/profile';
import { show as transitShow } from '@/routes/transit';
import { manage as treatmentsManage } from '@/routes/treatments';
import { index as weightIndex } from '@/routes/weight';
import type { Auth } from '@/types';

type Tab = {
    title: string;
    href: ReturnType<typeof dashboard>;
    icon: LucideIcon;
};

const TABS: Tab[] = [
    { title: 'Aujourd’hui', href: dashboard(), icon: Sun },
    { title: 'Journal', href: journalShow(), icon: NotebookPen },
    { title: 'Transit', href: transitShow(), icon: Droplets },
];

const tabClass = (active: boolean) =>
    cn(
        'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium',
        active ? 'text-primary' : 'text-muted-foreground',
    );

export function MobileTabBar() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const { isCurrentUrl } = useCurrentUrl();
    const [open, setOpen] = useState(false);
    const isMobile = useIsMobile();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const dark = resolvedAppearance === 'dark';

    useEffect(() => {
        if (!isMobile) setOpen(false);
    }, [isMobile]);

    const menuItems = [
        { title: 'Aliments', href: foodsIndex(), icon: Apple },
        { title: 'Budget et objectifs', href: budgetIndex(), icon: Target },
        { title: 'Statistiques', href: statsIndex(), icon: ChartColumn },
        { title: 'Traitements', href: treatmentsManage(), icon: Pill },
        { title: 'Poids', href: weightIndex(), icon: Scale },
        { title: 'Paramètres', href: editProfile(), icon: Settings },
        ...(auth.user.is_admin
            ? [
                  {
                      title: 'Utilisateurs',
                      href: adminUsersIndex(),
                      icon: UserCog,
                  },
              ]
            : []),
    ];
    const menuActive = menuItems.some((item) => isCurrentUrl(item.href));

    return (
        <>
            <nav
                aria-label="Navigation principale"
                className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur xl:hidden"
            >
                {TABS.map((tab) => {
                    const active = isCurrentUrl(tab.href);

                    return (
                        <Link
                            key={tab.title}
                            href={tab.href}
                            prefetch
                            aria-current={active ? 'page' : undefined}
                            className={tabClass(active)}
                        >
                            <tab.icon className="size-5" />
                            {tab.title}
                        </Link>
                    );
                })}
                <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    className={tabClass(menuActive)}
                    onClick={() => setOpen(true)}
                >
                    <Menu className="size-5" />
                    Menu
                </button>
            </nav>

            <Sheet open={open} onOpenChange={setOpen}>
                <SheetContent
                    side="bottom"
                    className="max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-t-2xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
                >
                    <SheetHeader>
                        <SheetTitle>Menu</SheetTitle>
                        <SheetDescription className="sr-only">
                            Autres pages de MyDiet
                        </SheetDescription>
                    </SheetHeader>
                    <ul className="grid gap-1 px-4">
                        {menuItems.map((item) => (
                            <li key={item.title}>
                                <Link
                                    href={item.href}
                                    onClick={() => setOpen(false)}
                                    className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-medium hover:bg-accent"
                                >
                                    <item.icon className="size-5" />
                                    {item.title}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <button
                                type="button"
                                data-test="theme-toggle"
                                onClick={() =>
                                    updateAppearance(dark ? 'light' : 'dark')
                                }
                                className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-base font-medium hover:bg-accent"
                            >
                                {dark ? (
                                    <Sun className="size-5" />
                                ) : (
                                    <Moon className="size-5" />
                                )}
                                {dark ? 'Mode clair' : 'Mode sombre'}
                            </button>
                        </li>
                        <li>
                            <Link
                                href={logout()}
                                as="button"
                                onClick={() => {
                                    setOpen(false);
                                    router.flushAll();
                                }}
                                className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-base font-medium hover:bg-accent"
                            >
                                <LogOut className="size-5" />
                                Se déconnecter
                            </Link>
                        </li>
                    </ul>
                </SheetContent>
            </Sheet>
        </>
    );
}
