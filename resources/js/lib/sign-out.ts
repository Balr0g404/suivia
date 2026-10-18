import { router } from '@inertiajs/react';
import { forgetThisDevice } from '@/lib/push';
import { logout } from '@/routes';

/** Signs out after this device stopped receiving the notifications of the account. */
export function signOut(): void {
    void forgetThisDevice().finally(() => {
        router.flushAll();
        router.visit(logout());
    });
}
