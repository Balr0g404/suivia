import { router } from '@inertiajs/react';
import { Copy, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import FoodEntryController from '@/actions/App/Http/Controllers/FoodEntryController';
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
    onEdit: (entry: Entry) => void;
    onDuplicate: (entry: Entry) => void;
};

export function EntryList({ groups, onEdit, onDuplicate }: Props) {
    if (groups.length === 0) {
        return (
            <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                Rien de saisi pour ce jour. Ajoutez un aliment avec le bouton +.
            </p>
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
                        <h2 className="mb-2 text-sm font-semibold text-muted-foreground">
                            {group.label}
                        </h2>
                    )}
                    <ul className="divide-y rounded-lg border">
                        {group.entries.map((entry) => (
                            <li
                                key={entry.id}
                                className="flex items-center gap-3 p-3"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium">
                                        {entry.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatNumber(entry.quantity_g, 2)} g
                                        {entry.eaten_at &&
                                            ` · ${entry.eaten_at}`}
                                    </p>
                                </div>
                                <p className="font-medium tabular-nums">
                                    {formatNumber(entry.kcal, 1)} kcal
                                </p>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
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
