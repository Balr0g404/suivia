import { Link, usePage } from '@inertiajs/react';
import { LogOut, Menu, Moon, Plus, Settings, Sun, UserCog } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ShortcutGrid } from '@/components/shortcut-grid';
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
import { useModules } from '@/lib/modules';
import { mobileNav } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { signOut } from '@/lib/sign-out';
import { index as adminUsersIndex } from '@/routes/admin/users';
import { edit as editProfile } from '@/routes/profile';
import type { Auth, NavItem } from '@/types';

const tabClass = (active: boolean) =>
    cn(
        'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium',
        active ? 'text-primary' : 'text-muted-foreground',
    );

const SHORT_TITLE: Record<string, string> = { 'Suivi transit': 'Transit' };

export function MobileTabBar() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const { modules, has } = useModules();
    const { isCurrentUrl } = useCurrentUrl();
    const [menuOpen, setMenuOpen] = useState(false);
    const [addOpen, setAddOpen] = useState(false);
    const isMobile = useIsMobile();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const dark = resolvedAppearance === 'dark';

    useEffect(() => {
        if (!isMobile) {
            setMenuOpen(false);
            setAddOpen(false);
        }
    }, [isMobile]);

    const { tabs, more } = mobileNav(modules);
    const canAdd =
        has('journal') || has('transit') || has('weight') || has('treatments');
    const menuItems: NavItem[] = [
        ...more,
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
    // The "+" button sits between the two halves of the bar.
    const left = tabs.slice(0, Math.ceil(tabs.length / 2));
    const right = tabs.slice(left.length);

    const renderTab = (tab: NavItem) => {
        const active = isCurrentUrl(tab.href);

        return (
            <Link
                key={tab.title}
                href={tab.href}
                prefetch
                aria-current={active ? 'page' : undefined}
                className={tabClass(active)}
            >
                {tab.icon && <tab.icon className="size-5" />}
                {SHORT_TITLE[tab.title] ?? tab.title}
            </Link>
        );
    };

    return (
        <>
            <nav
                aria-label="Navigation principale"
                className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur xl:hidden"
            >
                {left.map(renderTab)}
                {canAdd && (
                    <div className="flex flex-1 items-start justify-center">
                        <button
                            type="button"
                            aria-label="Ajouter"
                            aria-haspopup="dialog"
                            aria-expanded={addOpen}
                            data-test="quick-add"
                            className="-mt-5 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background"
                            onClick={() => setAddOpen(true)}
                        >
                            <Plus className="size-7" />
                        </button>
                    </div>
                )}
                {right.map(renderTab)}
                <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={menuOpen}
                    className={tabClass(menuActive)}
                    onClick={() => setMenuOpen(true)}
                >
                    <Menu className="size-5" />
                    Menu
                </button>
            </nav>

            <Sheet open={addOpen} onOpenChange={setAddOpen}>
                <SheetContent
                    side="bottom"
                    className="max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-t-2xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
                >
                    <SheetHeader>
                        <SheetTitle>Ajouter</SheetTitle>
                        <SheetDescription className="sr-only">
                            Noter un repas, un événement ou un poids
                        </SheetDescription>
                    </SheetHeader>
                    <ShortcutGrid
                        className="px-4"
                        onNavigate={() => setAddOpen(false)}
                    />
                </SheetContent>
            </Sheet>

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetContent
                    side="bottom"
                    className="max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-t-2xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
                >
                    <SheetHeader>
                        <SheetTitle>Menu</SheetTitle>
                        <SheetDescription className="sr-only">
                            Autres pages de Suivia
                        </SheetDescription>
                    </SheetHeader>
                    <ul className="grid gap-1 px-4">
                        {menuItems.map((item) => (
                            <li key={item.title}>
                                <Link
                                    href={item.href}
                                    onClick={() => setMenuOpen(false)}
                                    className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-medium hover:bg-accent"
                                >
                                    {item.icon && (
                                        <item.icon className="size-5" />
                                    )}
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
                            <button
                                type="button"
                                onClick={() => {
                                    setMenuOpen(false);
                                    signOut();
                                }}
                                className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-base font-medium hover:bg-accent"
                            >
                                <LogOut className="size-5" />
                                Se déconnecter
                            </button>
                        </li>
                    </ul>
                </SheetContent>
            </Sheet>
        </>
    );
}
