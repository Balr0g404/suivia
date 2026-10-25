import { Form } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import TreatmentController from '@/actions/App/Http/Controllers/TreatmentController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { SCHEDULE_OPTIONS, splitInterval, WEEKDAYS } from '@/lib/treatments';
import type {
    Schedule,
    Slot,
    Treatment,
    TreatmentTimeSlot,
} from '@/types/treatments';

type Props = {
    treatment: Treatment | null;
    slots: Slot[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    today: string;
};

const optionClass =
    'rounded-md border first:rounded-md last:rounded-md data-[variant=outline]:border-l';

const NO_SLOT = 'none';

const minutesOf = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);

    return hours * 60 + minutes;
};

/** The slot whose default time is the closest to a time of day. */
function closestSlot(slots: Slot[], time: string): number | null {
    return (
        [...slots].sort(
            (a, b) =>
                Math.abs(minutesOf(a.time) - minutesOf(time)) -
                Math.abs(minutesOf(b.time) - minutesOf(time)),
        )[0]?.id ?? null
    );
}

function Fields({
    treatment,
    slots,
    today,
    errors,
}: {
    treatment: Treatment | null;
    slots: Slot[];
    today: string;
    errors: Record<string, string>;
}) {
    const [schedule, setSchedule] = useState<Schedule>(
        treatment?.schedule ?? 'daily',
    );
    const [weekdays, setWeekdays] = useState<string[]>(
        (treatment?.weekdays ?? [1, 2, 3, 4, 5, 6, 7]).map(String),
    );
    const [times, setTimes] = useState<TreatmentTimeSlot[]>(
        treatment?.times.length
            ? treatment.times
            : [
                  {
                      time: '21:00',
                      dose: null,
                      slot_id: closestSlot(slots, '21:00'),
                  },
              ],
    );
    const [remind, setRemind] = useState(treatment?.remind ?? true);
    const [interval, setInterval] = useState(
        splitInterval(treatment?.min_interval_minutes ?? null),
    );
    const intervalTotal = interval.hours * 60 + interval.minutes;

    const setSlot = (index: number, patch: Partial<TreatmentTimeSlot>) =>
        setTimes((current) =>
            current.map((slot, i) =>
                i === index ? { ...slot, ...patch } : slot,
            ),
        );

    return (
        <>
            <div className="grid gap-2">
                <Label htmlFor="treatment-name">Nom</Label>
                <Input
                    id="treatment-name"
                    name="name"
                    required
                    maxLength={120}
                    defaultValue={treatment?.name ?? ''}
                    placeholder="Bilastine"
                />
                <InputError message={errors.name} />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="treatment-dose">Dose (posologie)</Label>
                <Input
                    id="treatment-dose"
                    name="dose"
                    maxLength={120}
                    defaultValue={treatment?.dose ?? ''}
                    placeholder="20 mg, 1 comprimé…"
                />
                <InputError message={errors.dose} />
            </div>

            <div className="grid gap-2">
                <Label>Quand le prendre</Label>
                <ToggleGroup
                    type="single"
                    variant="outline"
                    value={schedule}
                    aria-label="Planning de prise"
                    className="grid grid-cols-2 gap-2"
                    onValueChange={(value) =>
                        value && setSchedule(value as Schedule)
                    }
                >
                    {SCHEDULE_OPTIONS.map(([value, label]) => (
                        <ToggleGroupItem
                            key={value}
                            value={value}
                            className={optionClass}
                        >
                            {label}
                        </ToggleGroupItem>
                    ))}
                </ToggleGroup>
                <input type="hidden" name="schedule" value={schedule} />
                <InputError message={errors.schedule} />
            </div>

            {schedule === 'weekdays' && (
                <div className="grid gap-2">
                    <Label>Jours</Label>
                    <ToggleGroup
                        type="multiple"
                        variant="outline"
                        value={weekdays}
                        aria-label="Jours de la semaine"
                        className="grid grid-cols-7 gap-1"
                        onValueChange={setWeekdays}
                    >
                        {WEEKDAYS.map(([value, label]) => (
                            <ToggleGroupItem
                                key={value}
                                value={String(value)}
                                aria-label={label}
                                className={`${optionClass} px-0`}
                            >
                                {label.charAt(0).toUpperCase()}
                            </ToggleGroupItem>
                        ))}
                    </ToggleGroup>
                    {weekdays.map((day) => (
                        <input
                            key={day}
                            type="hidden"
                            name="weekdays[]"
                            value={day}
                        />
                    ))}
                    <InputError message={errors.weekdays} />
                </div>
            )}

            {schedule === 'interval' && (
                <div className="grid gap-2">
                    <Label htmlFor="treatment-interval">
                        Tous les combien de jours
                    </Label>
                    <Input
                        id="treatment-interval"
                        name="interval_days"
                        type="number"
                        inputMode="numeric"
                        min={2}
                        max={365}
                        required
                        defaultValue={treatment?.interval_days ?? 2}
                        className="tabular-nums"
                    />
                    <InputError message={errors.interval_days} />
                </div>
            )}

            {schedule !== 'as_needed' && (
                <div className="grid gap-3">
                    <Label>Heures de prise</Label>
                    {times.map((slot, index) => (
                        <div
                            key={index}
                            className="grid grid-cols-[1fr_7rem_auto] items-start gap-2"
                        >
                            <input
                                type="hidden"
                                name={`times[${index}][slot_id]`}
                                value={slot.slot_id ?? ''}
                            />
                            <Select
                                value={
                                    slot.slot_id === null
                                        ? NO_SLOT
                                        : String(slot.slot_id)
                                }
                                onValueChange={(value) => {
                                    const chosen = slots.find(
                                        (item) => String(item.id) === value,
                                    );

                                    setSlot(
                                        index,
                                        chosen
                                            ? {
                                                  slot_id: chosen.id,
                                                  time: chosen.time,
                                              }
                                            : { slot_id: null },
                                    );
                                }}
                            >
                                <SelectTrigger
                                    className="min-h-11 w-full"
                                    aria-label={`Créneau de la prise ${index + 1}`}
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {slots.map((item) => (
                                        <SelectItem
                                            key={item.id}
                                            value={String(item.id)}
                                        >
                                            {item.name}
                                        </SelectItem>
                                    ))}
                                    <SelectItem value={NO_SLOT}>
                                        Aucun créneau
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <Input
                                name={`times[${index}][time]`}
                                type="time"
                                required
                                value={slot.time}
                                aria-label={`Heure de la prise ${index + 1}`}
                                className="min-h-11 tabular-nums"
                                onChange={(event) =>
                                    setSlot(index, { time: event.target.value })
                                }
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-11"
                                aria-label={`Retirer la prise ${index + 1}`}
                                disabled={times.length === 1}
                                onClick={() =>
                                    setTimes((current) =>
                                        current.filter((_, i) => i !== index),
                                    )
                                }
                            >
                                <Trash2 />
                            </Button>
                            <Input
                                className="col-span-3"
                                name={`times[${index}][dose]`}
                                maxLength={120}
                                value={slot.dose ?? ''}
                                placeholder="Dose"
                                aria-label={`Dose de la prise ${index + 1}`}
                                onChange={(event) =>
                                    setSlot(index, { dose: event.target.value })
                                }
                            />
                            <InputError
                                className="col-span-3"
                                message={
                                    errors[`times.${index}.time`] ??
                                    errors[`times.${index}.dose`] ??
                                    errors[`times.${index}.slot_id`]
                                }
                            />
                        </div>
                    ))}
                    <InputError message={errors.times} />
                    <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 justify-self-start"
                        disabled={times.length >= 12}
                        onClick={() =>
                            setTimes((current) => [
                                ...current,
                                {
                                    time: '12:00',
                                    dose: null,
                                    slot_id: closestSlot(slots, '12:00'),
                                },
                            ])
                        }
                    >
                        <Plus /> Ajouter une heure
                    </Button>
                </div>
            )}

            <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                    <Label htmlFor="treatment-start">Début</Label>
                    <Input
                        id="treatment-start"
                        name="starts_on"
                        type="date"
                        required
                        defaultValue={treatment?.starts_on ?? today}
                        className="tabular-nums"
                    />
                    <InputError message={errors.starts_on} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="treatment-end">Fin (facultative)</Label>
                    <Input
                        id="treatment-end"
                        name="ends_on"
                        type="date"
                        defaultValue={treatment?.ends_on ?? ''}
                        className="tabular-nums"
                    />
                    <InputError message={errors.ends_on} />
                </div>
            </div>

            {schedule !== 'as_needed' && (
                <div className="grid gap-3 rounded-lg border p-3">
                    <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
                        <input
                            type="checkbox"
                            className="size-5"
                            checked={remind}
                            onChange={(event) =>
                                setRemind(event.target.checked)
                            }
                        />
                        Me prévenir si la prise n’est pas marquée comme faite
                    </label>
                    <input
                        type="hidden"
                        name="remind"
                        value={remind ? '1' : '0'}
                    />
                    <div className="grid gap-2">
                        <Label htmlFor="treatment-delay">
                            Délai après l’heure de prise (minutes)
                        </Label>
                        <Input
                            id="treatment-delay"
                            name="reminder_delay_minutes"
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={720}
                            disabled={!remind}
                            defaultValue={
                                treatment?.reminder_delay_minutes ?? 0
                            }
                            className="tabular-nums"
                        />
                        <InputError message={errors.reminder_delay_minutes} />
                    </div>
                </div>
            )}
            {schedule === 'as_needed' && (
                <div className="grid gap-3 rounded-lg border p-3">
                    <input
                        type="hidden"
                        name="reminder_delay_minutes"
                        value="0"
                    />
                    <input
                        type="hidden"
                        name="min_interval_minutes"
                        value={intervalTotal > 0 ? intervalTotal : ''}
                    />
                    <input
                        type="hidden"
                        name="remind"
                        value={remind && intervalTotal > 0 ? '1' : '0'}
                    />
                    <Label>Délai minimum entre deux prises (facultatif)</Label>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-2">
                            <Label
                                htmlFor="treatment-interval-hours"
                                className="text-muted-foreground"
                            >
                                Heures
                            </Label>
                            <Input
                                id="treatment-interval-hours"
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={168}
                                value={interval.hours}
                                className="tabular-nums"
                                onChange={(event) =>
                                    setInterval((current) => ({
                                        ...current,
                                        hours: Number(event.target.value) || 0,
                                    }))
                                }
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label
                                htmlFor="treatment-interval-minutes"
                                className="text-muted-foreground"
                            >
                                Minutes
                            </Label>
                            <Input
                                id="treatment-interval-minutes"
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={59}
                                value={interval.minutes}
                                className="tabular-nums"
                                onChange={(event) =>
                                    setInterval((current) => ({
                                        ...current,
                                        minutes:
                                            Number(event.target.value) || 0,
                                    }))
                                }
                            />
                        </div>
                    </div>
                    <InputError message={errors.min_interval_minutes} />
                    {intervalTotal > 0 && (
                        <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
                            <input
                                type="checkbox"
                                className="size-5"
                                checked={remind}
                                onChange={(event) =>
                                    setRemind(event.target.checked)
                                }
                            />
                            Me prévenir quand la prochaine prise est possible
                        </label>
                    )}
                </div>
            )}

            <div className="grid gap-2">
                <Label htmlFor="treatment-notes">Notes</Label>
                <Textarea
                    id="treatment-notes"
                    name="notes"
                    maxLength={1000}
                    defaultValue={treatment?.notes ?? ''}
                    rows={3}
                />
                <InputError message={errors.notes} />
            </div>
        </>
    );
}

export function TreatmentForm({
    treatment,
    slots,
    open,
    onOpenChange,
    today,
}: Props) {
    const action = treatment
        ? TreatmentController.update.form(treatment.id)
        : TreatmentController.store.form();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {treatment
                            ? 'Modifier le traitement'
                            : 'Nouveau traitement'}
                    </DialogTitle>
                    <DialogDescription>
                        Ce que vous prenez, en quelle quantité et à quels
                        moments.
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <Form
                        key={treatment?.id ?? 'new'}
                        {...action}
                        onSuccess={() => onOpenChange(false)}
                        className="space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <Fields
                                    treatment={treatment}
                                    slots={slots}
                                    today={today}
                                    errors={errors}
                                />
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full"
                                >
                                    Enregistrer
                                </Button>
                            </>
                        )}
                    </Form>
                )}
            </DialogContent>
        </Dialog>
    );
}
