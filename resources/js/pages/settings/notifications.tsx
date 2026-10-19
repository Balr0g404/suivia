import { Head, router } from '@inertiajs/react';
import { Bell, BellOff, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    disablePush,
    enablePush,
    isSubscribed,
    pushSupport,
    sendTestPush,
    type PushSupport,
} from '@/lib/push';
import { update } from '@/routes/settings/notifications';

type Props = {
    vapidPublicKey: string | null;
    hideMedicationNames: boolean;
    devices: number;
};

const SUPPORT_MESSAGE: Record<PushSupport, string> = {
    ready: 'Ce navigateur peut recevoir des notifications.',
    'needs-install':
        'Sur iPhone, ajoutez d’abord MyDiet à l’écran d’accueil (Partager, puis « Sur l’écran d’accueil »), puis rouvrez-le depuis l’icône.',
    denied: 'Les notifications sont bloquées pour ce site : autorisez-les dans les réglages du navigateur.',
    unsupported: 'Ce navigateur ne sait pas recevoir de notifications.',
};

export default function Notifications({
    vapidPublicKey,
    hideMedicationNames,
    devices,
}: Props) {
    const [support, setSupport] = useState<PushSupport>('unsupported');
    const [subscribed, setSubscribed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    useEffect(() => {
        setSupport(pushSupport());
        void isSubscribed().then(setSubscribed);
    }, []);

    const run = async (action: () => Promise<void>, done: string) => {
        setBusy(true);
        setMessage(null);

        try {
            await action();
            setMessage(done);
            setSubscribed(await isSubscribed());
            setSupport(pushSupport());
            router.reload({ only: ['devices'] });
        } catch (error) {
            setMessage(
                error instanceof Error &&
                    !error.message.startsWith('push request')
                    ? error.message
                    : 'L’opération a échoué. Réessayez dans un instant.',
            );
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Head title="Notifications" />

            <div className="max-w-xl space-y-6">
                <section className="space-y-3">
                    <h2 className="font-heading text-lg font-bold">
                        Sur ce téléphone
                    </h2>
                    {vapidPublicKey === null ? (
                        <p className="text-sm text-muted-foreground">
                            Les notifications ne sont pas configurées sur ce
                            serveur : il manque les clés VAPID.
                        </p>
                    ) : (
                        <>
                            <p className="text-sm text-muted-foreground">
                                {SUPPORT_MESSAGE[support]}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                Appareils enregistrés : {devices}. Pour des
                                rappels fiables, installez MyDiet sur l’écran
                                d’accueil (menu du navigateur, « Installer
                                l’application »).
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {subscribed ? (
                                    <Button
                                        variant="outline"
                                        className="min-h-11"
                                        disabled={busy}
                                        onClick={() =>
                                            void run(
                                                disablePush,
                                                'Notifications désactivées sur cet appareil.',
                                            )
                                        }
                                    >
                                        <BellOff /> Désactiver sur cet appareil
                                    </Button>
                                ) : (
                                    <Button
                                        className="min-h-11"
                                        disabled={busy || support !== 'ready'}
                                        onClick={() =>
                                            void run(
                                                () =>
                                                    enablePush(vapidPublicKey),
                                                'Notifications activées sur cet appareil.',
                                            )
                                        }
                                    >
                                        <Bell /> Activer sur cet appareil
                                    </Button>
                                )}
                                <Button
                                    variant="secondary"
                                    className="min-h-11"
                                    disabled={busy || devices === 0}
                                    onClick={() =>
                                        void run(
                                            sendTestPush,
                                            'Notification d’essai envoyée.',
                                        )
                                    }
                                >
                                    <Send /> Envoyer une notification d’essai
                                </Button>
                            </div>
                            {message && (
                                <p role="status" className="text-sm">
                                    {message}
                                </p>
                            )}
                        </>
                    )}
                </section>

                <section className="space-y-3">
                    <h2 className="font-heading text-lg font-bold">
                        Écran verrouillé
                    </h2>
                    <label className="flex min-h-11 items-start gap-3 text-sm">
                        <input
                            type="checkbox"
                            className="mt-0.5 size-5"
                            checked={hideMedicationNames}
                            onChange={(event) =>
                                router.patch(
                                    update.url(),
                                    {
                                        hide_medication_names:
                                            event.target.checked,
                                    },
                                    { preserveScroll: true },
                                )
                            }
                        />
                        <span>
                            Masquer le nom des médicaments dans les
                            notifications
                            <span className="block text-muted-foreground">
                                Le texte devient « Vous avez une prise à
                                effectuer ».
                            </span>
                        </span>
                    </label>
                </section>
            </div>
        </>
    );
}
