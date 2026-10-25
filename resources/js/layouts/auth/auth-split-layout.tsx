import { Link } from '@inertiajs/react';
import { Waves } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="grid min-h-dvh lg:grid-cols-2">
            <div className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-ocean-from to-ocean-to p-10 text-ocean-foreground lg:flex">
                <Waves
                    aria-hidden
                    className="pointer-events-none absolute -right-16 -bottom-10 size-96 opacity-10"
                />
                <Link
                    href={home()}
                    className="relative z-10 flex items-center gap-3 font-heading text-xl font-extrabold tracking-tight"
                >
                    <span className="flex size-10 items-center justify-center rounded-xl bg-ocean-foreground/15">
                        <AppLogoIcon className="size-6" />
                    </span>
                    Suivia
                </Link>
                <div className="relative z-10 max-w-md space-y-3">
                    <p className="font-heading text-3xl leading-tight font-extrabold text-balance">
                        Votre alimentation, simplement suivie.
                    </p>
                    <p className="text-ocean-foreground/80">
                        Calories, poids et transit au même endroit, pour mieux
                        comprendre vos journées.
                    </p>
                </div>
            </div>

            <div className="flex items-center justify-center px-6 py-10">
                <div className="w-full max-w-sm space-y-6">
                    <Link
                        href={home()}
                        className="flex items-center justify-center gap-2 font-heading text-lg font-extrabold tracking-tight lg:hidden"
                    >
                        <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <AppLogoIcon className="size-5" />
                        </span>
                        Suivia
                    </Link>
                    <div className="space-y-2 text-center lg:text-left">
                        <h1 className="text-2xl font-extrabold tracking-tight">
                            {title}
                        </h1>
                        <p className="text-sm text-balance text-muted-foreground">
                            {description}
                        </p>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
