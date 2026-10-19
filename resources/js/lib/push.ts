import { subscribe, test, unsubscribe } from '@/routes/push';

export type PushSupport = 'ready' | 'needs-install' | 'denied' | 'unsupported';

export type PushEnv = {
    hasServiceWorker: boolean;
    hasPushManager: boolean;
    hasNotification: boolean;
    permission: NotificationPermission;
    standalone: boolean;
    ios: boolean;
};

function browserEnv(): PushEnv {
    const hasNotification = typeof Notification !== 'undefined';

    return {
        hasServiceWorker: 'serviceWorker' in navigator,
        hasPushManager: 'PushManager' in window,
        hasNotification,
        permission: hasNotification ? Notification.permission : 'default',
        standalone: window.matchMedia('(display-mode: standalone)').matches,
        ios: /iPhone|iPad|iPod/.test(navigator.userAgent),
    };
}

/** Whether this browser can receive notifications now, and what is missing if not. */
export function pushSupport(env: PushEnv = browserEnv()): PushSupport {
    if (!env.hasServiceWorker || !env.hasPushManager || !env.hasNotification) {
        return 'unsupported';
    }

    // iOS only delivers web notifications to an app installed on the home screen.
    if (env.ios && !env.standalone) {
        return 'needs-install';
    }

    return env.permission === 'denied' ? 'denied' : 'ready';
}

export function urlBase64ToUint8Array(value: string): Uint8Array<ArrayBuffer> {
    const padded = (value + '='.repeat((4 - (value.length % 4)) % 4))
        .replace(/-/g, '+')
        .replace(/_/g, '/');
    const raw = atob(padded);
    const bytes = new Uint8Array(new ArrayBuffer(raw.length));

    for (let i = 0; i < raw.length; i++) {
        bytes[i] = raw.charCodeAt(i);
    }

    return bytes;
}

function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

async function send(url: string, method: string, body: unknown): Promise<void> {
    const response = await fetch(url, {
        method,
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-XSRF-TOKEN': xsrfToken(),
        },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const detail = (await response.json().catch(() => null)) as {
            message?: string;
        } | null;

        throw new Error(
            detail?.message ?? `push request failed (${response.status})`,
        );
    }
}

/** Registers the service worker as soon as the app loads, so the browser can offer the installation. */
export async function registerServiceWorker(
    nav: Navigator = navigator,
): Promise<void> {
    if (!('serviceWorker' in nav)) {
        return;
    }

    try {
        await nav.serviceWorker.register('/sw.js');
    } catch {
        // The app works without it.
    }
}

/** Registers the service worker, asks for the permission and gives the subscription to the server. */
export async function enablePush(publicKey: string): Promise<void> {
    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    if ((await Notification.requestPermission()) !== 'granted') {
        throw new Error('permission refused');
    }

    const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));
    const json = subscription.toJSON();

    await send(subscribe.url(), 'POST', {
        endpoint: json.endpoint,
        keys: json.keys,
    });
}

/** Forgets this device: server side first, then the browser subscription. */
export async function disablePush(): Promise<void> {
    const registration =
        await navigator.serviceWorker.getRegistration('/sw.js');
    const subscription = await registration?.pushManager.getSubscription();

    if (!subscription) {
        return;
    }

    await send(unsubscribe.url(), 'DELETE', {
        endpoint: subscription.endpoint,
    });
    await subscription.unsubscribe();
}

/** Whether this very browser is already subscribed (the page shows the button accordingly). */
export async function isSubscribed(): Promise<boolean> {
    if (!('serviceWorker' in navigator)) {
        return false;
    }

    const registration =
        await navigator.serviceWorker.getRegistration('/sw.js');

    return (await registration?.pushManager.getSubscription()) != null;
}

/** Asks the server to send a notification to every device of the person. */
export async function sendTestPush(): Promise<void> {
    await send(test.url(), 'POST', {});
}

/** Leaves this device out of the notifications of the person who signs out (a shared phone must not keep showing them). */
export async function forgetThisDevice(): Promise<void> {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
        return;
    }

    const timeout = new Promise<void>((resolve) => setTimeout(resolve, 2000));

    try {
        await Promise.race([disablePush(), timeout]);
    } catch {
        // The sign-out must go on whatever happens here.
    }
}
