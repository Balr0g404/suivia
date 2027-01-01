import { router, usePage } from '@inertiajs/react';
import { Bell, Pill } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { read, readAll } from '@/routes/notifications';
import type {
    AppNotification,
    SharedNotifications,
} from '@/types/notifications';

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
});

function formatDate(value: string | null): string {
    return value === null ? '' : dateFormatter.format(new Date(value));
}

/** The bell: the latest notifications of the signed-in person, unread first marked. */
export function NavNotifications({
    align = 'end',
}: {
    align?: 'start' | 'end';
}) {
    const { notifications } = usePage<{
        notifications: SharedNotifications | null;
    }>().props;

    if (notifications === null) {
        return null;
    }

    const { unreadCount, items } = notifications;
    const label = `Notifications, ${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`;

    const open = (notification: AppNotification) =>
        router.post(read.url(notification.id), {}, { preserveScroll: true });

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="relative size-11 group-data-[collapsible=icon]:size-8 [@media(pointer:coarse)]:group-data-[collapsible=icon]:size-11"
                    aria-label={label}
                >
                    <Bell />
                    {unreadCount > 0 && (
                        <span
                            aria-hidden
                            className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground ring-2 ring-background group-data-[collapsible=icon]:-top-1 group-data-[collapsible=icon]:-right-1 group-data-[collapsible=icon]:h-3.5 group-data-[collapsible=icon]:min-w-3.5 group-data-[collapsible=icon]:px-0.5 group-data-[collapsible=icon]:text-[9px] group-data-[collapsible=icon]:ring-sidebar [@media(pointer:coarse)]:group-data-[collapsible=icon]:top-0.5 [@media(pointer:coarse)]:group-data-[collapsible=icon]:right-0.5"
                        >
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={align} className="w-80 max-w-[92vw]">
                <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {unreadCount > 0 && (
                    <DropdownMenuItem
                        className="min-h-11 text-xs text-muted-foreground"
                        onSelect={(event) => {
                            event.preventDefault();
                            router.post(
                                readAll.url(),
                                {},
                                { preserveScroll: true },
                            );
                        }}
                    >
                        Tout marquer comme lu
                    </DropdownMenuItem>
                )}
                {items.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                        Aucune notification.
                    </p>
                ) : (
                    items.map((notification) => (
                        <DropdownMenuItem
                            key={notification.id}
                            className={`flex min-h-11 cursor-pointer items-start gap-3 px-3 py-2.5 ${notification.readAt === null ? 'bg-muted/40' : ''}`}
                            onClick={() => open(notification)}
                        >
                            <Pill className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium">
                                    {notification.title}
                                    {notification.readAt === null && (
                                        <span className="sr-only">
                                            {' '}
                                            (non lue)
                                        </span>
                                    )}
                                </p>
                                {notification.message && (
                                    <p className="mt-0.5 text-xs [overflow-wrap:anywhere] text-muted-foreground">
                                        {notification.message}
                                    </p>
                                )}
                                <p className="mt-1 text-[10px] text-muted-foreground">
                                    {formatDate(notification.createdAt)}
                                </p>
                            </div>
                        </DropdownMenuItem>
                    ))
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
