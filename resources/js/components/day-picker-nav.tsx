import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { fr } from 'react-day-picker/locale';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { dateToIso, isoToDate, shiftIsoDay } from '@/lib/date-only';
import { cn } from '@/lib/utils';

type Props = {
    value: string;
    today: string;
    onChange: (day: string) => void;
    min?: string;
    max?: string;
    id?: string;
    labelledBy?: string;
    describedBy?: string;
    invalid?: boolean;
    disabled?: boolean;
    className?: string;
};

export function DayPickerNav({
    value,
    today,
    onChange,
    min,
    max,
    id,
    labelledBy,
    describedBy,
    invalid,
    disabled,
    className,
}: Props) {
    const [open, setOpen] = useState(false);
    const allowed = (day: string) =>
        (!min || day >= min) && (!max || day <= max);
    const select = (day: string) => {
        if (!disabled && allowed(day)) {
            onChange(day);
            setOpen(false);
        }
    };
    const previous = shiftIsoDay(value, -1);
    const next = shiftIsoDay(value, 1);
    const selected = isoToDate(value);
    const fullDate = new Intl.DateTimeFormat('fr-FR', {
        dateStyle: 'full',
    }).format(selected);
    const label =
        value === today
            ? 'Aujourd’hui'
            : new Intl.DateTimeFormat('fr-FR', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
              }).format(selected);
    const arrowClass =
        'h-[38px] w-8 shrink-0 text-muted-foreground [@media(pointer:coarse)]:size-11';

    return (
        <div
            className={cn('flex min-w-0 items-center gap-0.5', className)}
            role="group"
            aria-labelledby={labelledBy}
            aria-label={labelledBy ? undefined : 'Navigation par jour'}
        >
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className={arrowClass}
                disabled={disabled || !allowed(previous)}
                aria-label="Jour précédent"
                onClick={() => select(previous)}
            >
                <ChevronLeft className="size-4" />
            </Button>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        id={id}
                        variant="ghost"
                        disabled={disabled}
                        aria-label={`Choisir une date : ${fullDate}`}
                        aria-describedby={describedBy}
                        aria-invalid={invalid || undefined}
                        className="h-[38px] min-w-0 gap-2 px-2 text-xs font-medium [@media(pointer:coarse)]:h-11"
                    >
                        <CalendarDays className="size-4 text-muted-foreground" />
                        <span>{label}</span>
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    align="center"
                    collisionPadding={12}
                    className="max-h-[var(--radix-popover-content-available-height)] w-auto overflow-y-auto p-0"
                    aria-label="Choisir une date"
                >
                    <Calendar
                        mode="single"
                        required
                        selected={selected}
                        defaultMonth={selected}
                        captionLayout={min && max ? 'dropdown' : 'label'}
                        startMonth={min ? isoToDate(min) : undefined}
                        endMonth={max ? isoToDate(max) : undefined}
                        today={isoToDate(today)}
                        locale={fr}
                        formatters={{
                            formatMonthDropdown: (day) =>
                                new Intl.DateTimeFormat('fr-FR', {
                                    month: 'short',
                                }).format(day),
                        }}
                        autoFocus
                        className="[--cell-size:2.25rem]"
                        disabled={[
                            ...(min ? [{ before: isoToDate(min) }] : []),
                            ...(max ? [{ after: isoToDate(max) }] : []),
                        ]}
                        onSelect={(day) => {
                            if (day) select(dateToIso(day));
                        }}
                    />
                    {value !== today && allowed(today) && (
                        <div className="border-t p-2">
                            <Button
                                type="button"
                                variant="ghost"
                                className="h-9 w-full text-xs"
                                onClick={() => select(today)}
                            >
                                Aujourd’hui
                            </Button>
                        </div>
                    )}
                </PopoverContent>
            </Popover>
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className={arrowClass}
                disabled={disabled || !allowed(next)}
                aria-label="Jour suivant"
                onClick={() => select(next)}
            >
                <ChevronRight className="size-4" />
            </Button>
        </div>
    );
}
