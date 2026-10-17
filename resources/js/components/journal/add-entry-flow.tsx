import { ScanBarcode, Search, PenLine } from 'lucide-react';
import { useState } from 'react';
import { EntryDetailsForm } from '@/components/journal/entry-details-form';
import { FoodAutocomplete } from '@/components/journal/food-autocomplete';
import { FoodForm } from '@/components/journal/food-form';
import { BarcodeScanner } from '@/components/scan/barcode-scanner';
import { LabelScanner } from '@/components/scan/label-scanner';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { ParsedLabel } from '@/lib/nutrition-label';
import type { ScanPhoto } from '@/lib/ocr/scan-label';
import { barcode as barcodeRoute } from '@/routes/foods';
import type { Entry, FoodItem } from '@/types/journal';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    date: string;
    /** An existing entry to edit; null to note a new meal. */
    entry: Entry | null;
};

type Step = 'choose' | 'search' | 'barcode' | 'create' | 'details';

const COLUMN_OF = {
    kcal: 'kcal_per_100g',
    protein: 'protein_per_100g',
    carbs: 'carbs_per_100g',
    sugars: 'sugars_per_100g',
    fat: 'fat_per_100g',
    saturated_fat: 'saturated_fat_per_100g',
    fiber: 'fiber_per_100g',
    salt: 'salt_per_100g',
} as const;

function initialFromLabel(parsed: ParsedLabel): Partial<FoodItem> {
    const initial: Partial<FoodItem> = { source: 'scan' };

    for (const key of parsed.found) {
        Object.assign(initial, { [COLUMN_OF[key]]: parsed.values[key] });
    }

    return initial;
}

export function AddEntryFlow({ open, onOpenChange, date, entry }: Props) {
    return (
        open && (
            <Flow
                key={entry?.id ?? 'new'}
                open={open}
                onOpenChange={onOpenChange}
                date={date}
                entry={entry}
            />
        )
    );
}

function Flow({ open, onOpenChange, date, entry }: Props) {
    const [step, setStep] = useState<Step>(entry ? 'details' : 'choose');
    const [food, setFood] = useState<FoodItem | null>(null);
    const [initial, setInitial] = useState<Partial<FoodItem>>({});
    const [lookupError, setLookupError] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [scan, setScan] = useState<ParsedLabel | null>(null);
    const [scanPhoto, setScanPhoto] = useState<ScanPhoto | null>(null);

    const choose = (picked: FoodItem) => {
        setFood(picked);
        setStep('details');
    };

    const create = (
        values: Partial<FoodItem> = {},
        parsed: ParsedLabel | null = null,
    ) => {
        setScan(parsed);
        if (!parsed) setScanPhoto(null);
        setInitial(values);
        setStep('create');
    };

    const lookup = async (code: string) => {
        setLookupError(null);

        try {
            const response = await fetch(barcodeRoute.url(code), {
                headers: { Accept: 'application/json' },
            });
            if (!response.ok) {
                throw new Error('lookup failed');
            }

            const { food: found } = (await response.json()) as {
                food: FoodItem | null;
            };

            if (found) {
                choose(found);
            } else {
                create({ barcode: code, source: 'scan' });
            }
        } catch {
            setLookupError('La recherche du code-barres a échoué.');
            setStep('choose');
        }
    };

    const title = entry ? 'Modifier l’entrée' : 'Ajouter à mon journal';

    return (
        <>
            <Dialog
                open={open && step !== 'create'}
                onOpenChange={onOpenChange}
            >
                <DialogContent className="max-h-[92dvh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {step === 'choose' || step === 'search'
                                ? 'Qu’avez-vous mangé ?'
                                : title}
                        </DialogTitle>
                        <DialogDescription>
                            {step === 'details'
                                ? 'Combien, quand, et à quel repas.'
                                : 'Choisissez comment retrouver l’aliment.'}
                        </DialogDescription>
                    </DialogHeader>

                    {step === 'choose' && (
                        <div className="grid gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                className="h-14 justify-start gap-3"
                                onClick={() => setStep('search')}
                            >
                                <Search className="size-5" /> Chercher dans mes
                                aliments
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                className="h-14 justify-start gap-3"
                                onClick={() => setStep('barcode')}
                            >
                                <ScanBarcode className="size-5" /> Scanner un
                                code-barres
                            </Button>
                            <LabelScanner
                                prominent
                                onResult={(parsed, photo) => {
                                    setScanPhoto(photo);
                                    create(initialFromLabel(parsed), parsed);
                                }}
                            />
                            <Button
                                type="button"
                                variant="outline"
                                className="h-14 justify-start gap-3"
                                onClick={() => create()}
                            >
                                <PenLine className="size-5" /> Saisir à la main
                            </Button>
                            {lookupError && (
                                <p
                                    role="alert"
                                    className="text-sm text-destructive"
                                >
                                    {lookupError}
                                </p>
                            )}
                        </div>
                    )}

                    {step === 'search' && (
                        <div className="grid gap-3">
                            <FoodAutocomplete
                                value={query}
                                onChange={setQuery}
                                onSelect={choose}
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => setStep('choose')}
                            >
                                Retour
                            </Button>
                        </div>
                    )}

                    {step === 'barcode' && (
                        <BarcodeScanner
                            onDetected={(code) => void lookup(code)}
                            onCancel={() => setStep('choose')}
                        />
                    )}

                    {step === 'details' && (
                        <EntryDetailsForm
                            key={food?.id ?? 'entry'}
                            food={food}
                            date={date}
                            entry={entry}
                            onChangeFood={() => setStep('choose')}
                            onDone={() => onOpenChange(false)}
                        />
                    )}
                </DialogContent>
            </Dialog>

            <FoodForm
                food={null}
                open={open && step === 'create'}
                onOpenChange={(next) => {
                    if (!next) {
                        setStep((current) =>
                            current === 'create' ? 'choose' : current,
                        );
                    }
                }}
                initial={initial}
                scan={scan}
                scanPhoto={scanPhoto}
                onSaved={choose}
            />
        </>
    );
}
