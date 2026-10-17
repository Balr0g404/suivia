import AppLogoIcon from '@/components/app-logo-icon';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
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
            </header>
            <header className="hidden h-14 shrink-0 items-center gap-2 border-b border-sidebar-border/50 px-4 xl:flex">
                <SidebarTrigger className="-ml-1" />
                {breadcrumbs.length > 0 && (
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                )}
            </header>
        </>
    );
}
