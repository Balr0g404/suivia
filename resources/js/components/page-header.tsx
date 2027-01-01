import type { ReactNode } from 'react';

type Props = {
    title: string;
    description?: string;
    actions?: ReactNode;
};

export function PageHeader({ title, description, actions }: Props) {
    return (
        <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
                <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
                    {title}
                </h1>
                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {actions && (
                <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
                    {actions}
                </div>
            )}
        </header>
    );
}
