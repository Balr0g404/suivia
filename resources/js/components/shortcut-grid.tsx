import { Link } from '@inertiajs/react';
import { useModules } from '@/lib/modules';
import { requestQuickAdd } from '@/lib/quick-add';
import { SHORTCUTS } from '@/lib/shortcuts';
import { cn } from '@/lib/utils';

type Props = {
    /** Called after a tile is chosen, e.g. to close the sheet that holds the grid. */
    onNavigate?: () => void;
    className?: string;
};

/** Big "add something" tiles, limited to the modules the user turned on. */
export function ShortcutGrid({ onNavigate, className }: Props) {
    const { has } = useModules();
    const shortcuts = SHORTCUTS.filter((shortcut) => has(shortcut.module));

    if (shortcuts.length === 0) {
        return null;
    }

    return (
        <ul className={cn('grid grid-cols-2 gap-3', className)}>
            {shortcuts.map((shortcut) => (
                <li key={shortcut.id} className="min-w-0">
                    <Link
                        href={shortcut.href().url}
                        data-test={`shortcut-${shortcut.id}`}
                        onClick={(event) => {
                            const plain =
                                event.button === 0 &&
                                !(
                                    event.metaKey ||
                                    event.ctrlKey ||
                                    event.shiftKey ||
                                    event.altKey
                                );

                            if (shortcut.quickAdd && plain) {
                                requestQuickAdd(shortcut.quickAdd);
                            }

                            onNavigate?.();
                        }}
                        className="flex min-h-20 items-center justify-between gap-2 rounded-2xl border bg-card px-4 py-3 shadow-soft transition-colors hover:bg-accent"
                    >
                        <span className="min-w-0">
                            <span className="block text-xs text-muted-foreground">
                                {shortcut.prefix}
                            </span>
                            <span className="block font-heading text-lg font-bold [overflow-wrap:anywhere]">
                                {shortcut.title}
                            </span>
                        </span>
                        <shortcut.icon
                            className={cn('size-8 shrink-0', shortcut.tone)}
                            aria-hidden
                        />
                    </Link>
                </li>
            ))}
        </ul>
    );
}
