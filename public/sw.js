// Service worker limited to notifications: it keeps nothing offline and leaves the app's own requests alone.
self.addEventListener('push', (event) => {
    const payload = event.data ? event.data.json() : {};

    event.waitUntil(
        self.registration.showNotification(payload.title || 'MyDiet', {
            body: payload.body || '',
            icon: payload.icon || '/icon-192.png',
            tag: payload.tag,
            data: payload.data || {},
        }),
    );
});

// Chrome only offers "Install the app" to a site whose worker listens to fetch. This listener answers nothing:
// every request goes to the network as if there were no worker.
self.addEventListener('fetch', () => {});

self.addEventListener('install', () => self.skipWaiting());

// Take control of the open pages at once, so a click on a notification can steer them.
self.addEventListener('activate', (event) =>
    event.waitUntil(self.clients.claim()),
);

self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    const target = new URL(
        (event.notification.data && event.notification.data.url) ||
            '/traitements',
        self.location.origin,
    );

    // Only ever open pages of this site.
    if (target.origin !== self.location.origin) {
        return;
    }

    event.waitUntil(
        self.clients
            .matchAll({ type: 'window', includeUncontrolled: true })
            .then((windows) => {
                for (const client of windows) {
                    if ('focus' in client) {
                        return client
                            .navigate(target.href)
                            .then(() => client.focus())
                            .catch(() => self.clients.openWindow(target.href));
                    }
                }

                return self.clients.openWindow(target.href);
            }),
    );
});
