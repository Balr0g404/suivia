import { router } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { index } from '@/routes/stats';
type Option = readonly [string, string];

const FOOD_OPTIONS: readonly Option[] = [
    ['7', '7 jours'],
    ['30', '30 jours'],
    ['90', '90 jours'],
    ['12m', '12 mois'],
    ['custom', 'Personnalisée'],
];

type Props = {
    period: { key: string; from: string; to: string };
    errors: Record<string, string>;
    url?: (query: Record<string, string>) => ReturnType<typeof index>;
    keep?: Record<string, string>;
    options?: readonly Option[];
};

export function PeriodPicker({
    period,
    errors,
    url,
    keep,
    options = FOOD_OPTIONS,
}: Props) {
    const [customChosen, setCustom] = useState(period.key === 'custom');
    // A validation error means the custom form was just submitted: keep it open.
    const custom =
        customChosen || Boolean(errors.from || errors.to || errors.period);
    const [from, setFrom] = useState(period.from);
    const [to, setTo] = useState(period.to);

    const visit = (query: Record<string, string>) =>
        router.get(
            (url ?? ((q) => index({ query: q })))({ ...keep, ...query }),
            {},
            { preserveScroll: true },
        );

    return (
        <div className="space-y-3">
            <ToggleGroup
                type="single"
                variant="outline"
                value={custom ? 'custom' : period.key}
                aria-label="Période"
                className="flex-wrap justify-start"
                onValueChange={(value) => {
                    if (!value) {
                        return;
                    }

                    if (value === 'custom') {
                        setCustom(true);

                        return;
                    }

                    setCustom(false);
                    visit({ period: value });
                }}
            >
                {options.map(([value, label]) => (
                    <ToggleGroupItem key={value} value={value}>
                        {label}
                    </ToggleGroupItem>
                ))}
            </ToggleGroup>

            {custom && (
                <form
                    className="flex flex-wrap items-end gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        visit({ period: 'custom', from, to });
                    }}
                >
                    <div className="grid gap-1.5">
                        <Label htmlFor="stats-from">Du</Label>
                        <Input
                            id="stats-from"
                            type="date"
                            value={from}
                            onChange={(event) => setFrom(event.target.value)}
                            required
                            className="w-auto tabular-nums"
                        />
                    </div>
                    <div className="grid gap-1.5">
                        <Label htmlFor="stats-to">Au</Label>
                        <Input
                            id="stats-to"
                            type="date"
                            value={to}
                            onChange={(event) => setTo(event.target.value)}
                            required
                            className="w-auto tabular-nums"
                        />
                    </div>
                    <Button type="submit">Appliquer</Button>
                    <div className="w-full">
                        <InputError message={errors.from} />
                        <InputError message={errors.to} />
                        <InputError message={errors.period} />
                    </div>
                </form>
            )}
        </div>
    );
}
