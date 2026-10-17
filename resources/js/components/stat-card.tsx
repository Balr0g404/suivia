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
        <div className="flex min-w-0 flex-col rounded-xl border bg-card p-3 shadow-soft">
            <dt className="flex items-start gap-1.5 text-xs leading-tight font-medium text-muted-foreground">
                <Icon className="mt-px size-3.5 shrink-0" aria-hidden />
                <span className="min-w-0">{label}</span>
            </dt>
            <dd className="mt-auto pt-1 font-heading text-xl font-bold [overflow-wrap:anywhere] tabular-nums sm:text-2xl">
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
