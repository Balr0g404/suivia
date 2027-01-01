import { Link } from '@inertiajs/react';
import type { ComponentProps } from 'react';
import { requestQuickAdd } from '@/lib/quick-add';
import type { Shortcut } from '@/lib/shortcuts';

type Props = Omit<ComponentProps<typeof Link>, 'href' | 'onClick'> & {
    shortcut: Shortcut;
    /** Called after a plain or modified click, e.g. to close a sheet. */
    onNavigate?: () => void;
};

/**
 * Goes to the page of a shortcut and opens its form there. A modified click
 * (new tab, new window) only follows the link.
 */
export function QuickAddLink({ shortcut, onNavigate, ...props }: Props) {
    return (
        <Link
            {...props}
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
        />
    );
}
