import { router } from "@inertiajs/react";
import { BellRing, CheckCheck, CircleCheck } from "lucide-react";
import TreatmentDoseController from "@/actions/App/Http/Controllers/TreatmentDoseController";
import { DoseRow } from "@/components/treatments/dose-row";
import { Button } from "@/components/ui/button";
import { dueNow, nextPending } from "@/lib/pillbox";
import type { Dose, Slot } from "@/types/treatments";

/** Takes the doses one after the other (each answer reloads the page), so none is lost to a race. */
function takeAll(ids: number[]) {
    const [first, ...rest] = ids;

    if (first === undefined) {
        return;
    }

    router.post(
        TreatmentDoseController.take.url(first),
        {},
        { preserveScroll: true, onFinish: () => takeAll(rest) },
    );
}

/** What is due now or late, whatever the slot; when nothing is, what comes next. */
export function DueNow({ doses, slots }: { doses: Dose[]; slots: Slot[] }) {
    const due = dueNow(doses);
    const slotName = (dose: Dose) =>
        slots.find((slot) => slot.id === dose.slot_id)?.name;

    if (due.length === 0) {
        const next = nextPending(doses);
        const where = next ? slotName(next) : undefined;

        return (
            <p className="flex items-center gap-2 rounded-xl border bg-card p-4 text-sm shadow-soft">
                <CircleCheck
                    className="size-5 shrink-0 text-primary"
                    aria-hidden
                />
                {next
                    ? `Rien à prendre pour le moment. Prochaine prise : ${where ? `${where} à ` : ""}${next.time}.`
                    : "Tout est à jour."}
            </p>
        );
    }

    return (
        <section
            aria-labelledby="due-now-title"
            className="overflow-hidden rounded-xl border-2 border-primary bg-accent shadow-soft"
        >
            <div className="flex items-center gap-2 p-3 pb-1">
                <BellRing
                    className="size-5 text-accent-foreground"
                    aria-hidden
                />
                <h2
                    id="due-now-title"
                    className="font-heading text-lg font-bold text-accent-foreground"
                >
                    À prendre maintenant
                </h2>
                <span className="ml-auto text-sm font-medium text-accent-foreground tabular-nums">
                    {due.length}
                </span>
            </div>
            <ul className="divide-y divide-primary/20">
                {due.map((dose) => (
                    <DoseRow
                        key={dose.id}
                        dose={dose}
                        slotName={slotName(dose)}
                    />
                ))}
            </ul>
            {due.length > 1 && (
                <div className="p-3 pt-2">
                    <Button
                        className="min-h-11 w-full"
                        onClick={() => takeAll(due.map((dose) => dose.id))}
                    >
                        <CheckCheck /> Tout cocher
                    </Button>
                </div>
            )}
        </section>
    );
}
