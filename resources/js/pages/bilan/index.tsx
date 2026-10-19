import { Head, useForm } from '@inertiajs/react';
import { ChevronDown, FileDown, Save } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { exportMethod, show, update } from '@/routes/bilan';

type Option = { value: string; label: string };

type Props = {
    groups: Option[];
    kinds: Option[];
    cells: Record<string, Record<string, string>>;
};

export default function Bilan({ groups, kinds, cells }: Props) {
    const form = useForm<{ cells: Record<string, Record<string, string>> }>({
        cells: Object.fromEntries(
            groups.map((group) => [
                group.value,
                Object.fromEntries(
                    kinds.map((kind) => [
                        kind.value,
                        cells[group.value]?.[kind.value] ?? '',
                    ]),
                ),
            ]),
        ),
    });

    const setCell = (group: string, kind: string, value: string) =>
        form.setData('cells', {
            ...form.data.cells,
            [group]: { ...form.data.cells[group], [kind]: value },
        });

    return (
        <>
            <Head title="Bilan" />

            <form
                className="space-y-6 p-4 md:p-6"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.put(update.url(), { preserveScroll: true });
                }}
            >
                <PageHeader
                    title="Bilan : goûts et aversions"
                    description="Pour chaque groupe d’aliments, notez ce que vous aimez, ce que vous évitez, ce qui vous gêne et ce qui vous fait peur."
                    actions={
                        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                            <Button
                                asChild
                                variant="outline"
                                className="min-h-11"
                            >
                                <a href={exportMethod.url()}>
                                    <FileDown /> Exporter en PDF
                                </a>
                            </Button>
                            <Button
                                type="submit"
                                className="min-h-11"
                                disabled={form.processing}
                            >
                                <Save /> Enregistrer
                            </Button>
                        </div>
                    }
                />

                <div className="space-y-4">
                    {groups.map((group) => {
                        const filled = kinds.filter(
                            (kind) =>
                                form.data.cells[group.value][
                                    kind.value
                                ].trim() !== '',
                        ).length;

                        return (
                            <details
                                key={group.value}
                                className="group rounded-2xl border bg-card shadow-soft"
                            >
                                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-4 [&::-webkit-details-marker]:hidden">
                                    <h2 className="font-heading text-lg font-bold">
                                        {group.label}
                                    </h2>
                                    <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
                                        {filled > 0 &&
                                            `${filled} / ${kinds.length} renseigné${filled > 1 ? 's' : ''}`}
                                        <ChevronDown
                                            aria-hidden
                                            className="size-5 transition-transform group-open:rotate-180"
                                        />
                                    </span>
                                </summary>
                                <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2 xl:grid-cols-4">
                                    {kinds.map((kind) => {
                                        const id = `${group.value}-${kind.value}`;

                                        return (
                                            <div
                                                key={kind.value}
                                                className="grid gap-1.5"
                                            >
                                                <Label htmlFor={id}>
                                                    {kind.label}
                                                </Label>
                                                <Textarea
                                                    id={id}
                                                    rows={3}
                                                    maxLength={2000}
                                                    value={
                                                        form.data.cells[
                                                            group.value
                                                        ][kind.value]
                                                    }
                                                    onChange={(event) =>
                                                        setCell(
                                                            group.value,
                                                            kind.value,
                                                            event.target.value,
                                                        )
                                                    }
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            </details>
                        );
                    })}
                </div>

                <Button
                    type="submit"
                    className="min-h-12 w-full sm:w-auto"
                    disabled={form.processing}
                >
                    <Save /> Enregistrer le bilan
                </Button>
            </form>
        </>
    );
}

Bilan.layout = {
    breadcrumbs: [{ title: 'Bilan', href: show() }],
};
