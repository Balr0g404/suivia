import { describe, expect, it } from 'vite-plus/test';
import {
    forgetThisDevice,
    registerServiceWorker,
    pushSupport,
    urlBase64ToUint8Array,
    type PushEnv,
} from './push';

const env = (overrides: Partial<PushEnv> = {}): PushEnv => ({
    hasServiceWorker: true,
    hasPushManager: true,
    hasNotification: true,
    permission: 'default',
    standalone: false,
    ios: false,
    ...overrides,
});

describe('pushSupport', () => {
    it('is ready on Android Chrome, installed or not', () => {
        expect(pushSupport(env())).toBe('ready');
        expect(pushSupport(env({ standalone: true }))).toBe('ready');
    });

    it('is unsupported without service workers, push or notifications', () => {
        expect(pushSupport(env({ hasServiceWorker: false }))).toBe(
            'unsupported',
        );
        expect(pushSupport(env({ hasPushManager: false }))).toBe('unsupported');
        expect(pushSupport(env({ hasNotification: false }))).toBe(
            'unsupported',
        );
    });

    it('needs the home screen installation on iOS only', () => {
        expect(pushSupport(env({ ios: true }))).toBe('needs-install');
        expect(pushSupport(env({ ios: true, standalone: true }))).toBe('ready');
    });

    it('is denied once the permission was refused', () => {
        expect(pushSupport(env({ permission: 'denied' }))).toBe('denied');
    });
});

describe('urlBase64ToUint8Array', () => {
    it('decodes the URL-safe base64 of a VAPID key', () => {
        expect([...urlBase64ToUint8Array('AQID-_8')]).toEqual([
            1, 2, 3, 251, 255,
        ]);
    });
});

describe('forgetThisDevice', () => {
    it('never fails nor blocks the sign-out when the browser cannot do push', async () => {
        await expect(forgetThisDevice()).resolves.toBeUndefined();
    });
});

describe('registerServiceWorker', () => {
    it('registers the worker so the browser can offer the installation', async () => {
        const calls: string[] = [];
        const nav = {
            serviceWorker: {
                register: (url: string) => {
                    calls.push(url);

                    return Promise.resolve({});
                },
            },
        } as unknown as Navigator;

        await registerServiceWorker(nav);

        expect(calls).toEqual(['/sw.js']);
    });

    it('does nothing without service worker support and never throws', async () => {
        await expect(
            registerServiceWorker({} as Navigator),
        ).resolves.toBeUndefined();

        const failing = {
            serviceWorker: { register: () => Promise.reject(new Error('no')) },
        } as unknown as Navigator;

        await expect(registerServiceWorker(failing)).resolves.toBeUndefined();
    });
});
