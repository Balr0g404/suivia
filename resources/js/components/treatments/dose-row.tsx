import { router } from "@inertiajs/react";
import {
    Check,
    Clock,
    MoreHorizontal,
    RotateCcw,
    SkipForward,
} from "lucide-react";
import { useState } from "react";
import TreatmentDoseController from "@/actions/App/Http/Controllers/TreatmentDoseController";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { lateLabel } from "@/lib/pillbox";
import type { Dose } from "@/types/treatments";

const post = (url: string) => router.post(url, {}, { preserveScroll: true });

/** Changes the time a dose was taken at (taken a bit earlier or later than the tap). */
function TakenTimeDialog({
    dose,
    open,
    onOpenChange,
}: {
    dose: Dose;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const [time, setTime] = useState(dose.taken_time ?? "");

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Heure de prise</DialogTitle>
                    <DialogDescription>{dose.name}</DialogDescription>
                </DialogHeader>
                <Input
                    type="time"
                    value={time}
                    aria-label={`Heure de prise de ${dose.name}`}
                    className="w-40 tabular-nums"
                    onChange={(event) => setTime(event.target.value)}
                />
                <DialogFooter>
                    <Button
                        className="min-h-11"
                        disabled={time === ""}
                        onClick={() =>
                            router.post(
                                TreatmentDoseController.take.url(dose.id),
                                {
                                    taken_at: `${(dose.taken_at ?? "").slice(0, 10)}T${time}`,
                                },
                                {
                                    preserveScroll: true,
                                    onSuccess: () => onOpenChange(false),
                                },
                            )
                        }
                    >
                        OK
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/** One dose of the day: a round check to take it, the rest (skip, change the time, put back) in a menu. */
export function DoseRow({
    dose,
    slotName,
}: {
    dose: Dose;
    /** Shown under the name when the row is out of its slot (the "À prendre maintenant" block). */
    slotName?: string;
}) {
    const [editing, setEditing] = useState(false);
    const taken = dose.status === "taken";
    const skipped = dose.status === "skipped";
    const late = dose.status === "pending" && dose.overdue;

    return (
        <li className="flex items-center gap-2 p-2 pl-1">
            <button
                type="button"
                className="grid size-11 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-default"
                aria-label={
                    taken
                        ? `${dose.name} : pris`
                        : `Marquer ${dose.name} comme pris`
                }
                disabled={dose.status !== "pending"}
                onClick={() => post(TreatmentDoseController.take.url(dose.id))}
            >
                <span
                    className={`grid size-6 place-items-center rounded-full border-2 border-primary ${taken ? "bg-primary text-primary-foreground" : skipped ? "border-muted-foreground/40" : ""}`}
                >
                    {taken && <Check className="size-4" aria-hidden />}
                    {skipped && (
                        <SkipForward
                            className="size-3.5 text-muted-foreground"
                            aria-hidden
                        />
                    )}
                </span>
            </button>
            <div className="min-w-0 flex-1">
                <p
                    className={`font-medium [overflow-wrap:anywhere] ${skipped ? "text-muted-foreground line-through" : ""}`}
                >
                    {dose.name}
                    {dose.dose && (
                        <span className="font-normal text-muted-foreground">
                            {" "}
                            · {dose.dose}
                        </span>
                    )}
                </p>
                <p className="text-sm text-muted-foreground">
                    {taken
                        ? `Pris${dose.taken_time ? ` à ${dose.taken_time}` : ""}`
                        : skipped
                          ? "Sautée"
                          : `${slotName ? `${slotName} · ` : ""}prévu à ${dose.time}`}
                </p>
            </div>
            {late && dose.late_minutes !== null && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground tabular-nums">
                    <Clock className="size-3" aria-hidden />
                    {lateLabel(dose.late_minutes)}
                </span>
            )}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0"
                        aria-label={`Autres actions pour ${dose.name}`}
                    >
                        <MoreHorizontal />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    {dose.status === "pending" && (
                        <DropdownMenuItem
                            className="min-h-11"
                            onSelect={() =>
                                post(TreatmentDoseController.skip.url(dose.id))
                            }
                        >
                            <SkipForward /> Sauter
                        </DropdownMenuItem>
                    )}
                    {taken && (
                        <DropdownMenuItem
                            className="min-h-11"
                            onSelect={() => setEditing(true)}
                        >
                            <Clock /> Modifier l’heure
                        </DropdownMenuItem>
                    )}
                    {dose.status !== "pending" && (
                        <DropdownMenuItem
                            className="min-h-11"
                            onSelect={() =>
                                post(TreatmentDoseController.reset.url(dose.id))
                            }
                        >
                            <RotateCcw /> Remettre en attente
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
            {taken && (
                <TakenTimeDialog
                    key={dose.taken_at}
                    dose={dose}
                    open={editing}
                    onOpenChange={setEditing}
                />
            )}
        </li>
    );
}
