import { Clock } from "lucide-react";
import { DoseRow } from "@/components/treatments/dose-row";
import type { Compartment } from "@/lib/pillbox";

function state(group: Compartment): string {
    if (group.late > 0) {
        return `${group.late} en retard`;
    }

    if (group.expected === 0) {
        return "rien de prévu";
    }

    return group.taken === group.expected ? "terminé" : "à prendre";
}

/** The pillbox: one tile per slot of the day, and the doses of the open one underneath. */
export function SlotGrid({
    compartments,
    openKey,
    onOpen,
}: {
    compartments: Compartment[];
    openKey: string | null;
    onOpen: (key: string | null) => void;
}) {
    const open = compartments.find((group) => group.key === openKey);

    return (
        <section className="space-y-3" aria-label="Journée">
            <div className="grid grid-cols-2 gap-2">
                {compartments.map((group) => {
                    const finished =
                        group.expected > 0 && group.taken === group.expected;

                    return (
                        <button
                            key={group.key}
                            type="button"
                            aria-pressed={group.key === openKey}
                            onClick={() =>
                                onOpen(group.key === openKey ? null : group.key)
                            }
                            className={`min-h-16 rounded-xl border bg-card p-3 text-left shadow-soft outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${group.late > 0 ? "border-primary bg-accent" : ""} ${finished ? "opacity-60" : ""} ${group.key === openKey ? "ring-2 ring-primary" : ""}`}
                        >
                            <span className="flex items-center justify-between gap-2">
                                <span className="font-heading font-bold">
                                    {group.name}
                                </span>
                                {group.slot && (
                                    <span className="text-xs text-muted-foreground tabular-nums">
                                        {group.slot.time}
                                    </span>
                                )}
                            </span>
                            <span className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                                {group.late > 0 && (
                                    <Clock
                                        className="size-3.5 text-primary"
                                        aria-hidden
                                    />
                                )}
                                <span className="font-semibold text-foreground tabular-nums">
                                    {group.taken}/{group.expected}
                                </span>
                                · {state(group)}
                            </span>
                        </button>
                    );
                })}
            </div>
            {open && (
                <div className="overflow-hidden rounded-xl border bg-card shadow-soft">
                    <h2 className="px-4 pt-3 font-heading font-bold">
                        {open.name}
                    </h2>
                    {open.doses.length === 0 ? (
                        <p className="p-4 text-sm text-muted-foreground">
                            Rien de prévu dans ce créneau.
                        </p>
                    ) : (
                        <ul className="divide-y">
                            {open.doses.map((dose) => (
                                <DoseRow key={dose.id} dose={dose} />
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </section>
    );
}
