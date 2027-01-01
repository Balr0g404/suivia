/** A number and its unit, read as one piece of text. */
export function Figure({ value, unit }: { value: string; unit?: string }) {
    return (
        <p className="[overflow-wrap:anywhere]">
            <span className="font-heading text-2xl leading-tight font-extrabold tracking-tight tabular-nums">
                {value}
            </span>
            {unit && (
                <span className="text-sm text-muted-foreground"> {unit}</span>
            )}
        </p>
    );
}
