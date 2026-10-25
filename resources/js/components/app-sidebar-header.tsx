import AppLogoIcon from '@/components/app-logo-icon';
import { NavNotifications } from '@/components/nav-notifications';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs: _breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    return (
        <>
            <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4 xl:h-14 xl:justify-end xl:border-b-0 xl:px-6">
                <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground xl:hidden">
                    <AppLogoIcon className="size-4" />
                </span>
                <span className="font-heading font-bold tracking-tight xl:hidden">
                    Suivia
                </span>
                <div className="ml-auto xl:ml-0">
                    <NavNotifications />
                </div>
            </header>
        </>
    );
}
