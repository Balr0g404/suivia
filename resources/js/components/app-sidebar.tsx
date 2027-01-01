import { Link, usePage } from '@inertiajs/react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavNotifications } from '@/components/nav-notifications';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
} from '@/components/ui/sidebar';
import { useModules } from '@/lib/modules';
import { navGroups } from '@/lib/navigation';
import { dashboard } from '@/routes';
import type { Auth } from '@/types';

export function AppSidebar() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const { modules } = useModules();

    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader className="flex-row items-center gap-1 px-3 pt-5 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:px-2">
                <SidebarMenu className="min-w-0 flex-1">
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <NavNotifications align="start" />
            </SidebarHeader>

            <SidebarContent>
                <NavMain groups={navGroups(auth.user.is_admin, modules)} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
                <SidebarTrigger className="size-9 self-end group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:self-center [@media(pointer:coarse)]:size-11 [@media(pointer:coarse)]:group-data-[collapsible=icon]:size-11" />
            </SidebarFooter>
        </Sidebar>
    );
}
