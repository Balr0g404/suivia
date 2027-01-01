import { cn } from '@/lib/utils';

const TONE = {
    default: 'bg-primary',
    near: 'bg-budget-near',
    over: 'bg-budget-over',
} as const;

type Props = {
    /** Percentage; anything outside 0–100 is clamped. */
    value: number;
    label: string;
    valueText?: string;
    tone?: keyof typeof TONE;
    className?: string;
};

export function ProgressBar({
    value,
    label,
    valueText,
    tone = 'default',
    className,
}: Props) {
    const width = Math.min(100, Math.max(0, value));

    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(width)}
            aria-valuetext={valueText}
            className={cn(
                'h-1.5 overflow-hidden rounded-full bg-muted',
                className,
            )}
        >
            <div
                className={cn('h-full rounded-full', TONE[tone])}
                style={{ width: `${width}%` }}
            />
        </div>
    );
}
