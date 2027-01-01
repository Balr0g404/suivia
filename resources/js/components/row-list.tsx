import type { ReactNode } from 'react';

/** Rows separated by a line, without a frame around them. */
export function RowList({
    label,
    children,
}: {
    /** Names the list when no heading does. */
    label?: string;
    children: ReactNode;
}) {
    return (
        <ul aria-label={label} className="divide-y border-y">
            {children}
        </ul>
    );
}

type RowProps = {
    label: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
};

/** Label, content and actions side by side; stacked on a phone. */
export function Row({ label, actions, children }: RowProps) {
    return (
        <li className="grid gap-x-6 gap-y-2 py-4 md:grid-cols-[9rem_minmax(0,1fr)_auto] md:items-center md:py-6">
            <div className="min-w-0 [overflow-wrap:anywhere]">{label}</div>
            <div className="min-w-0">{children}</div>
            {actions && (
                <div className="mt-1 flex flex-wrap gap-2 *:flex-1 md:mt-0 md:*:flex-none">
                    {actions}
                </div>
            )}
        </li>
    );
}
