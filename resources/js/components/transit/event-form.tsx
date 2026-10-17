import { Form } from '@inertiajs/react';
import { useState } from 'react';
import TransitEventController from '@/actions/App/Http/Controllers/TransitEventController';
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
import { BRISTOL_LABELS, URGENCY_LABELS, isInNight } from '@/lib/transit';
import type { NightWindow, TransitEvent, TransitType } from '@/types/transit';

type Props = {
    open: boolean;
    type: TransitType;
    event: TransitEvent | null;
    date: string;
    today: string;
    now: string;
    night: NightWindow;
    onOpenChange: (open: boolean) => void;
};

export function EventForm({
    open,
    type,
    event,
    onOpenChange,
    ...context
}: Props) {
    const title = event
        ? type === 'void'
            ? 'Modifier la miction'
            : 'Modifier la selle'
        : type === 'void'
          ? 'Nouvelle miction'
          : 'Nouvelle selle';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        L’heure est celle de Paris ; elle est préremplie avec
                        l’heure actuelle.
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <EventFields
                        key={event?.id ?? `new-${type}`}
                        type={type}
                        event={event}
                        onDone={() => onOpenChange(false)}
                        {...context}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

function ToggleField({
    name,
    label,
    checked,
    onChange,
    error,
}: {
    name: string;
    label: string;
    checked: boolean;
    onChange: (value: boolean) => void;
    error?: string;
}) {
    return (
        <div>
            <label className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
                <span>{label}</span>
                <input
                    type="checkbox"
                    role="switch"
                    className="size-5"
                    checked={checked}
                    onChange={(e) => onChange(e.target.checked)}
                />
            </label>
            <input type="hidden" name={name} value={checked ? 1 : 0} />
            <InputError message={error} />
        </div>
    );
}

function EventFields({
    type,
    event,
    date,
    today,
    now,
    night,
    onDone,
}: Omit<Props, 'open' | 'onOpenChange'> & { onDone: () => void }) {
    const initialWhen =
        event?.occurred_at ??
        (date === today ? now : `${date}T${now.slice(11, 16)}`);

    const [when, setWhen] = useState(initialWhen);
    const [asleep, setAsleep] = useState(
        event?.asleep ?? isInNight(initialWhen.slice(11, 16), night),
    );
    const [asleepTouched, setAsleepTouched] = useState(event !== null);
    const [urgency, setUrgency] = useState(event?.urgency_level ?? 0);
    const [leak, setLeak] = useState(event?.leak ?? false);
    const [bristol, setBristol] = useState<number | null>(
        event?.bristol ?? null,
    );
    const [stoolUrgent, setStoolUrgent] = useState(
        event?.stool_urgent ?? false,
    );
    const [pain, setPain] = useState(event?.straining_or_pain ?? false);
    const [blood, setBlood] = useState(event?.blood ?? false);

    const action = event
        ? TransitEventController.update.form(event.id)
        : TransitEventController.store.form();

    const changeWhen = (value: string) => {
        setWhen(value);
        if (!asleepTouched && value.length >= 16) {
            setAsleep(isInNight(value.slice(11, 16), night));
        }
    };

    return (
        <Form {...action} onSuccess={onDone} className="space-y-4">
            {({ processing, errors }) => (
                <>
                    {!event && <input type="hidden" name="type" value={type} />}

                    <div className="grid gap-2">
                        <Label htmlFor="occurred_at">Date et heure</Label>
                        <Input
                            id="occurred_at"
                            name="occurred_at"
                            type="datetime-local"
                            required
                            value={when}
                            onChange={(e) => changeWhen(e.target.value)}
                        />
                        <InputError message={errors.occurred_at} />
                        <InputError message={errors.type} />
                    </div>

                    {type === 'void' ? (
                        <>
                            <ToggleField
                                name="asleep"
                                label="Réveillé(e) pendant le sommeil pour uriner"
                                checked={asleep}
                                onChange={(value) => {
                                    setAsleep(value);
                                    setAsleepTouched(true);
                                }}
                                error={errors.asleep}
                            />

                            <fieldset className="grid gap-2">
                                <legend className="mb-1 text-sm font-medium">
                                    Urgence
                                </legend>
                                <input
                                    type="hidden"
                                    name="urgency_level"
                                    value={urgency}
                                />
                                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                                    {URGENCY_LABELS.map((label, level) => (
                                        <Button
                                            key={label}
                                            type="button"
                                            size="sm"
                                            variant={
                                                urgency === level
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            aria-pressed={urgency === level}
                                            className="h-auto min-h-11 flex-col gap-0 py-2 whitespace-normal"
                                            onClick={() => setUrgency(level)}
                                        >
                                            <span className="text-base font-semibold">
                                                {level}
                                            </span>
                                            <span className="text-[10px] leading-tight font-normal">
                                                {label}
                                            </span>
                                        </Button>
                                    ))}
                                </div>
                                <InputError message={errors.urgency_level} />
                            </fieldset>

                            <ToggleField
                                name="leak"
                                label="Fuite"
                                checked={leak}
                                onChange={setLeak}
                                error={errors.leak}
                            />
                        </>
                    ) : (
                        <>
                            <fieldset className="grid gap-2">
                                <legend className="mb-1 text-sm font-medium">
                                    Consistance (échelle de Bristol)
                                </legend>
                                <input
                                    type="hidden"
                                    name="bristol"
                                    value={bristol ?? ''}
                                />
                                <div className="grid grid-cols-4 gap-1 sm:grid-cols-7">
                                    {[1, 2, 3, 4, 5, 6, 7].map((level) => (
                                        <Button
                                            key={level}
                                            type="button"
                                            size="sm"
                                            variant={
                                                bristol === level
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            aria-pressed={bristol === level}
                                            aria-label={`Type ${level} : ${BRISTOL_LABELS[level]}`}
                                            onClick={() => setBristol(level)}
                                        >
                                            {level}
                                        </Button>
                                    ))}
                                </div>
                                <p className="min-h-5 text-sm text-muted-foreground">
                                    {bristol === null
                                        ? 'Choisissez un type de 1 à 7.'
                                        : BRISTOL_LABELS[bristol]}
                                </p>
                                <InputError message={errors.bristol} />
                            </fieldset>

                            <ToggleField
                                name="stool_urgent"
                                label="Urgence"
                                checked={stoolUrgent}
                                onChange={setStoolUrgent}
                                error={errors.stool_urgent}
                            />
                            <ToggleField
                                name="straining_or_pain"
                                label="Douleur ou effort"
                                checked={pain}
                                onChange={setPain}
                                error={errors.straining_or_pain}
                            />
                            <ToggleField
                                name="blood"
                                label="Sang"
                                checked={blood}
                                onChange={setBlood}
                                error={errors.blood}
                            />
                        </>
                    )}

                    <div className="grid gap-2">
                        <Label htmlFor="comment">Commentaire (optionnel)</Label>
                        <Textarea
                            id="comment"
                            name="comment"
                            rows={3}
                            maxLength={1000}
                            defaultValue={event?.comment ?? ''}
                        />
                        <InputError message={errors.comment} />
                    </div>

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
    );
}
