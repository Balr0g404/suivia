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
            <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4 xl:hidden">
                <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                    <AppLogoIcon className="size-4" />
                </span>
                <span className="font-heading font-bold tracking-tight">
                    MyDiet
                </span>
                <div className="ml-auto">
                    <NavNotifications />
                </div>
            </header>
        </>
    );
}
