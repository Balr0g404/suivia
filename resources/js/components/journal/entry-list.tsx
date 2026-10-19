import { router } from '@inertiajs/react';
import {
    Copy,
    ChevronRight,
    MoreVertical,
    NotebookPen,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import FoodEntryController from '@/actions/App/Http/Controllers/FoodEntryController';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { emotionOf } from '@/lib/emotions';
import { formatNumber } from '@/lib/nutrition';
import type { Entry, EntryGroup } from '@/types/journal';

type Props = {
    groups: EntryGroup[];
    onCreate: () => void;
    onEdit: (entry: Entry) => void;
    onDuplicate: (entry: Entry) => void;
};

export function EntryList({ groups, onCreate, onEdit, onDuplicate }: Props) {
    if (groups.length === 0) {
        return (
            <section className="flex items-start gap-3 py-3">
                <NotebookPen className="mt-1 size-6 shrink-0 text-primary" />
                <div>
                    <h2 className="font-semibold">
                        Votre journée commence ici.
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Ajoutez votre premier aliment. Vos repas apparaîtront au
                        fil de la journée.
                    </p>
                    <Button
                        variant="link"
                        className="mt-1 h-10 px-0"
                        onClick={onCreate}
                    >
                        <Plus />
                        Ajouter un premier aliment
                    </Button>
                </div>
            </section>
        );
    }

    return (
        <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">Les repas du jour</h2>
                <span className="text-xs text-muted-foreground">
                    {groups.length} repas ·{' '}
                    {groups.reduce(
                        (sum, group) => sum + group.entries.length,
                        0,
                    )}{' '}
                    aliments
                </span>
            </div>
            {groups.map((group) => {
                const times = group.entries
                    .map((entry) => entry.eaten_at)
                    .filter((time): time is string => time !== null)
                    .sort();
                const time =
                    times.length === 0
                        ? null
                        : times[0] === times[times.length - 1]
                          ? times[0]
                          : `${times[0]}–${times[times.length - 1]}`;
                const kcal = group.entries.reduce(
                    (sum, entry) => sum + entry.kcal,
                    0,
                );
                return (
                    <details
                        data-meal
                        key={group.meal}
                        className="group/meal border-b"
                    >
                        <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 py-4 [&::-webkit-details-marker]:hidden">
                            <span className="flex min-w-0 items-center gap-3">
                                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open/meal:rotate-90" />
                                <span className="min-w-0">
                                    <span className="block font-medium [overflow-wrap:anywhere]">
                                        {group.label}
                                    </span>
                                    <span className="mt-1 block text-xs text-muted-foreground">
                                        {group.entries.length} aliment
                                        {group.entries.length > 1 ? 's' : ''}
                                        {time && ` · ${time}`}
                                    </span>
                                </span>
                            </span>
                            <span className="shrink-0 text-sm font-semibold tabular-nums">
                                {formatNumber(kcal, 1)}
                                <span className="ml-1 text-xs font-normal text-muted-foreground">
                                    kcal
                                </span>
                            </span>
                        </summary>
                        <ul className="divide-y pb-2">
                            {group.entries.map((entry) => (
                                <li
                                    key={entry.id}
                                    className="flex items-center gap-2 py-2 pl-7"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="font-medium [overflow-wrap:anywhere] whitespace-normal">
                                            {entry.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground tabular-nums">
                                            {entry.brand && (
                                                <>{entry.brand} · </>
                                            )}
                                            {formatNumber(entry.quantity_g, 2)}{' '}
                                            g
                                            {entry.eaten_at &&
                                                ` · ${entry.eaten_at}`}
                                            {emotionOf(entry.emotion) && (
                                                <>
                                                    {' · '}
                                                    <span aria-hidden>
                                                        {
                                                            emotionOf(
                                                                entry.emotion,
                                                            )?.emoji
                                                        }
                                                    </span>{' '}
                                                    {
                                                        emotionOf(entry.emotion)
                                                            ?.label
                                                    }
                                                </>
                                            )}
                                        </p>
                                        {entry.emotion_comment && (
                                            <p className="mt-0.5 text-xs [overflow-wrap:anywhere] text-muted-foreground italic">
                                                {entry.emotion_comment}
                                            </p>
                                        )}
                                    </div>
                                    <p className="shrink-0 font-heading font-bold tabular-nums">
                                        {formatNumber(entry.kcal, 1)} kcal
                                    </p>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-11 shrink-0"
                                                aria-label={`Actions pour ${entry.name}`}
                                            >
                                                <MoreVertical />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem
                                                onSelect={() => onEdit(entry)}
                                            >
                                                <Pencil /> Modifier
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onSelect={() =>
                                                    onDuplicate(entry)
                                                }
                                            >
                                                <Copy /> Dupliquer…
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                variant="destructive"
                                                onSelect={() => {
                                                    if (
                                                        window.confirm(
                                                            `Supprimer « ${entry.name} » ?`,
                                                        )
                                                    ) {
                                                        router.delete(
                                                            FoodEntryController.destroy.url(
                                                                entry.id,
                                                            ),
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        );
                                                    }
                                                }}
                                            >
                                                <Trash2 /> Supprimer
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </li>
                            ))}
                        </ul>
                    </details>
                );
            })}
        </div>
    );
}
