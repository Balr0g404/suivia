import type { LucideIcon } from 'lucide-react';

type Props = {
    icon: LucideIcon;
    label: string;
    value: string;
    hint?: string;
};

export function StatCard({ icon: Icon, label, value, hint }: Props) {
    return (
        <div className="rounded-xl border bg-card p-3 shadow-soft">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Icon className="size-3.5" aria-hidden />
                {label}
            </dt>
            <dd className="mt-1 font-heading text-2xl font-bold tabular-nums">
                {value}
            </dd>
            {hint && (
                <p className="text-xs text-budget-near" role="note">
                    {hint}
                </p>
            )}
        </div>
    );
}
