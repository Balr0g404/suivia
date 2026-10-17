import { router } from '@inertiajs/react';
import {
    Copy,
    MoreVertical,
    NotebookPen,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import FoodEntryController from '@/actions/App/Http/Controllers/FoodEntryController';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
            <EmptyState
                icon={NotebookPen}
                title="Rien de saisi pour ce jour"
                description="Ajoutez votre premier aliment pour cette journée."
                action={
                    <Button className="min-h-11" onClick={onCreate}>
                        <Plus /> Ajouter un aliment
                    </Button>
                }
            />
        );
    }

    return (
        <div className="space-y-6">
            {groups.map((group) => (
                <section
                    key={group.label ?? '__none__'}
                    aria-label={group.label ?? 'Sans libellé'}
                >
                    {group.label !== null && (
                        <h2 className="mb-2 px-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                            {group.label}
                        </h2>
                    )}
                    <ul className="divide-y rounded-xl border bg-card shadow-soft">
                        {group.entries.map((entry) => (
                            <li
                                key={entry.id}
                                className="flex items-center gap-2 px-4 py-2"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium [overflow-wrap:anywhere] whitespace-normal">
                                        {entry.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground tabular-nums">
                                        {formatNumber(entry.quantity_g, 2)} g
                                        {entry.eaten_at &&
                                            ` · ${entry.eaten_at}`}
                                    </p>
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
                                            onSelect={() => onDuplicate(entry)}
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
                </section>
            ))}
        </div>
    );
}
