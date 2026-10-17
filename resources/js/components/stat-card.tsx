import type { LucideIcon } from 'lucide-react';

type Props = {
    icon: LucideIcon;
    label: string;
    value: string;
    hint?: string;
    hintTone?: 'warning' | 'muted';
};

export function StatCard({
    icon: Icon,
    label,
    value,
    hint,
    hintTone = 'warning',
}: Props) {
    return (
        <div className="min-w-0 rounded-xl border bg-card p-3 shadow-soft">
            <dt className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Icon className="size-3.5 shrink-0" aria-hidden />
                {label}
            </dt>
            <dd className="mt-1 font-heading text-xl font-bold [overflow-wrap:anywhere] tabular-nums sm:text-2xl">
                {value}
            </dd>
            {hint && (
                <p
                    className={`text-xs ${hintTone === 'warning' ? 'text-budget-near' : 'text-muted-foreground'}`}
                    role="note"
                >
                    {hint}
                </p>
            )}
        </div>
    );
}
