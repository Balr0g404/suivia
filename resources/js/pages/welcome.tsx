import { Head, Link, usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
import { dashboard, login } from '@/routes';
import type { Auth } from '@/types';

export default function Welcome() {
    const { auth } = usePage<{ auth: Auth }>().props;

    return (
        <>
            <Head title="Bienvenue" />
            <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-linear-to-br from-ocean-from to-ocean-to px-6 text-center text-ocean-foreground">
                <span className="flex size-16 items-center justify-center rounded-2xl bg-ocean-foreground/15">
                    <AppLogoIcon className="size-10" />
                </span>
                <div className="max-w-md space-y-3">
                    <h1 className="text-4xl font-extrabold tracking-tight">
                        MyDiet
                    </h1>
                    <p className="text-balance text-ocean-foreground/80">
                        Votre alimentation, votre poids et votre transit,
                        simplement suivis.
                    </p>
                </div>
                <Button asChild size="lg" variant="secondary">
                    <Link href={auth.user ? dashboard() : login()}>
                        {auth.user ? 'Ouvrir MyDiet' : 'Se connecter'}
                    </Link>
                </Button>
            </main>
        </>
    );
}
