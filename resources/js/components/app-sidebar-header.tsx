import AppLogoIcon from '@/components/app-logo-icon';
import { NavNotifications } from '@/components/nav-notifications';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs: _breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    return (
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4 xl:hidden">
            <AppLogoIcon className="size-7" />
            <span className="font-heading font-bold tracking-tight">
                Suivia
            </span>
            <div className="ml-auto">
                <NavNotifications />
            </div>
        </header>
    );
}
