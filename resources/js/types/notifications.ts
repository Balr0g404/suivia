export type AppNotification = {
    id: string;
    kind: string | null;
    title: string;
    message: string | null;
    url: string | null;
    readAt: string | null;
    createdAt: string | null;
};

export type SharedNotifications = {
    unreadCount: number;
    items: AppNotification[];
};
