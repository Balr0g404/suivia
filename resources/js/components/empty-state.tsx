import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type Props = {
    icon: LucideIcon;
    title: string;
    description: string;
    action?: ReactNode;
};

export function EmptyState({ icon: Icon, title, description, action }: Props) {
    return (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card/50 p-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Icon className="size-6" />
            </span>
            <div className="space-y-1">
                <p className="font-heading text-base font-bold">{title}</p>
                <p className="mx-auto max-w-sm text-sm text-balance text-muted-foreground">
                    {description}
                </p>
            </div>
            {action}
        </div>
    );
}
