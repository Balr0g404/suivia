import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { useModules } from '@/lib/modules';
import type { ModuleKey } from '@/lib/modules';
import { edit as editModules, update } from '@/routes/settings/modules';

type Props = {
    available: { value: ModuleKey; label: string; description: string }[];
};

export default function Modules({ available }: Props) {
    const { modules } = useModules();
    const [saving, setSaving] = useState(false);

    const toggle = (module: ModuleKey, enabled: boolean) =>
        router.put(
            update.url(),
            {
                modules: enabled
                    ? [...modules, module]
                    : modules.filter((current) => current !== module),
            },
            {
                preserveScroll: true,
                onStart: () => setSaving(true),
                onFinish: () => setSaving(false),
            },
        );

    return (
        <>
            <Head title="Modules" />

            <div className="max-w-xl space-y-6">
                <section className="space-y-3">
                    <h2 className="font-heading text-lg font-bold">
                        Modules actifs
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Gardez uniquement ce dont vous avez besoin : les modules
                        désactivés disparaissent de la navigation et de
                        l’accueil. Vos données sont conservées.
                    </p>
                    <ul className="divide-y rounded-xl border bg-card">
                        {available.map((module) => (
                            <li key={module.value}>
                                <label className="flex min-h-16 cursor-pointer items-start gap-3 p-4 text-sm">
                                    <input
                                        type="checkbox"
                                        className="mt-0.5 size-5"
                                        disabled={saving}
                                        checked={modules.includes(module.value)}
                                        onChange={(event) =>
                                            toggle(
                                                module.value,
                                                event.target.checked,
                                            )
                                        }
                                    />
                                    <span>
                                        <span className="font-medium">
                                            {module.label}
                                        </span>
                                        <span className="block text-muted-foreground">
                                            {module.description}
                                        </span>
                                    </span>
                                </label>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </>
    );
}

Modules.layout = {
    breadcrumbs: [{ title: 'Modules', href: editModules() }],
};
