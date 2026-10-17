import { Link, useForm } from '@inertiajs/react';
import { ScanBarcode } from 'lucide-react';
import { useState } from 'react';
import FoodController from '@/actions/App/Http/Controllers/FoodController';
import InputError from '@/components/input-error';
import { BarcodeScanner } from '@/components/scan/barcode-scanner';
import { LabelScanner } from '@/components/scan/label-scanner';
import { RecropLabel } from '@/components/scan/recrop-label';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import {
    basisNote,
    checkNutritionConsistency,
    type LabelKey,
    type LabelValues,
    type ParsedLabel,
} from '@/lib/nutrition-label';
import type { ScanPhoto } from '@/lib/ocr/scan-label';
import { index } from '@/routes/foods';
import type { FoodItem } from '@/types/journal';

type Props = {
    food: FoodItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Starting values for a new food (for example a scanned barcode). */
    initial?: Partial<FoodItem>;
    /** A label scanned before the form opened, to mark which values were read, repaired or deduced. */
    scan?: ParsedLabel | null;
    /** The photo that was scanned before the form opened, so it can be read again on a chosen region. */
    scanPhoto?: ScanPhoto | null;
    onSaved?: (food: FoodItem) => void;
};

const NUTRIENT_FIELDS = [
    ['kcal_per_100g', 'kcal', 'Calories (kcal / 100 g)', 900],
    ['protein_per_100g', 'protein', 'Protéines (g)', 100],
    ['carbs_per_100g', 'carbs', 'Glucides (g)', 100],
    ['sugars_per_100g', 'sugars', 'dont sucres (g)', 100],
    ['fat_per_100g', 'fat', 'Lipides (g)', 100],
    ['saturated_fat_per_100g', 'saturated_fat', 'dont saturés (g)', 100],
    ['fiber_per_100g', 'fiber', 'Fibres (g)', 100],
    ['salt_per_100g', 'salt', 'Sel (g)', 100],
] as const;

type NutrientColumn = (typeof NUTRIENT_FIELDS)[number][0];

type FormData = {
    name: string;
    brand: string;
    barcode: string;
    source: 'manual' | 'scan';
    confirm_duplicate: boolean;
} & Record<NutrientColumn, string>;

type ScanMark = 'scanned' | 'repaired' | 'deduced' | 'converted';

const SCAN_MARK: Record<ScanMark, string> = {
    scanned: 'lu par scan, à vérifier',
    repaired: 'corrigé automatiquement (virgule), à vérifier',
    deduced: 'déduit des calories, à vérifier',
    converted: 'converti depuis la portion, à vérifier',
};

function marksOf(parsed: ParsedLabel): Map<LabelKey, ScanMark> {
    return new Map(
        parsed.found.map((key) => [
            key,
            parsed.deduced.includes(key)
                ? 'deduced'
                : parsed.converted.includes(key)
                  ? 'converted'
                  : parsed.repaired.includes(key)
                    ? 'repaired'
                    : 'scanned',
        ]),
    );
}

/** What to tell the user about a scan: the analysis' warnings, else the doubt about the basis. */
function notesOf(parsed: ParsedLabel): string[] {
    const note = basisNote(parsed);

    return parsed.warnings.length > 0 ? parsed.warnings : note ? [note] : [];
}

const text = (value: number | string | null | undefined) =>
    value === null || value === undefined ? '' : String(value);

function initialData(
    food: FoodItem | null,
    initial?: Partial<FoodItem>,
): FormData {
    const base = food ?? initial ?? {};

    return {
        name: text(base.name),
        brand: text(base.brand),
        barcode: text(base.barcode),
        source: initial?.source === 'scan' ? 'scan' : 'manual',
        confirm_duplicate: false,
        kcal_per_100g: text(base.kcal_per_100g),
        protein_per_100g: text(base.protein_per_100g),
        carbs_per_100g: text(base.carbs_per_100g),
        sugars_per_100g: text(base.sugars_per_100g),
        fat_per_100g: text(base.fat_per_100g),
        saturated_fat_per_100g: text(base.saturated_fat_per_100g),
        fiber_per_100g: text(base.fiber_per_100g),
        salt_per_100g: text(base.salt_per_100g),
    };
}

export function FoodForm(props: Props) {
    const { food, open, onOpenChange, initial } = props;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {food ? 'Modifier l’aliment' : 'Nouvel aliment'}
                    </DialogTitle>
                    <DialogDescription>
                        Valeurs pour 100 g. Modifier un aliment ne change pas
                        les entrées déjà saisies.
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <FoodFields
                        key={food?.id ?? `new-${initial?.barcode ?? ''}`}
                        {...props}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

function FoodFields({
    food,
    onOpenChange,
    initial,
    scan = null,
    scanPhoto = null,
    onSaved,
}: Props) {
    const [scanNotes, setScanNotes] = useState<string[]>(() =>
        scan ? notesOf(scan) : [],
    );
    const form = useForm<FormData>(initialData(food, initial));
    const [scanned, setScanned] = useState<Map<LabelKey, ScanMark>>(() =>
        food === null && scan ? marksOf(scan) : new Map(),
    );
    const [photo, setPhoto] = useState<ScanPhoto | null>(scanPhoto);
    // The scanner button shows its own re-crop link once it has scanned a photo itself.
    const [scannedHere, setScannedHere] = useState(false);
    const [scanningBarcode, setScanningBarcode] = useState(false);

    const columnOf = (key: LabelKey): NutrientColumn =>
        NUTRIENT_FIELDS.find((field) => field[1] === key)![0];

    const applyLabel = (parsed: ParsedLabel, replace = false) => {
        const { values, found } = parsed;

        if (replace) {
            // A new reading of the same photo replaces what the previous one filled in.
            for (const key of scanned.keys()) {
                if (!found.includes(key)) form.setData(columnOf(key), '');
            }
        }

        for (const key of found) {
            form.setData(columnOf(key), String(values[key]));
        }
        form.setData('source', 'scan');
        setScanned(marksOf(parsed));
        setScanNotes(notesOf(parsed));
    };

    const edit = (column: NutrientColumn, value: string) => {
        form.setData(column, value);
        const key = NUTRIENT_FIELDS.find((field) => field[0] === column)![1];
        setScanned((current) => {
            const next = new Map(current);
            next.delete(key);

            return next;
        });
    };

    const numbers: LabelValues = {};
    for (const [column, key] of NUTRIENT_FIELDS) {
        if (form.data[column] !== '') {
            numbers[key] = Number(form.data[column]);
        }
    }
    const warnings = [...scanNotes, ...checkNutritionConsistency(numbers)];

    const submit = (confirmDuplicate: boolean) => {
        form.transform((data) => ({
            ...data,
            confirm_duplicate: confirmDuplicate,
            source:
                data.source === 'scan' || food?.source !== 'scan'
                    ? data.source
                    : undefined,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: (page: unknown) => {
                const saved = (page as { flash?: { food?: FoodItem } }).flash
                    ?.food;
                onOpenChange(false);
                if (saved) {
                    onSaved?.(saved);
                }
            },
        };

        if (food) {
            form.put(FoodController.update.url(food.id), options);
        } else {
            form.post(FoodController.store.url(), options);
        }
    };

    const duplicate = (form.errors as Record<string, string | undefined>)
        .duplicate;

    return (
        <form
            className="space-y-4"
            onSubmit={(event) => {
                event.preventDefault();
                submit(false);
            }}
        >
            <LabelScanner
                onResult={(parsed, taken, replace) => {
                    applyLabel(parsed, replace);
                    setPhoto(taken);
                    setScannedHere(true);
                }}
            />
            {photo && !scannedHere && (
                <RecropLabel
                    photo={photo}
                    onResult={(parsed, taken) => {
                        applyLabel(parsed, true);
                        setPhoto(taken);
                    }}
                />
            )}

            <div className="grid gap-2">
                <Label htmlFor="food-name">Nom</Label>
                <Input
                    id="food-name"
                    required
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                />
                <InputError message={form.errors.name} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="food-brand">Marque (facultatif)</Label>
                <Input
                    id="food-brand"
                    value={form.data.brand}
                    onChange={(event) =>
                        form.setData('brand', event.target.value)
                    }
                />
                <InputError message={form.errors.brand} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="food-barcode">Code-barres (facultatif)</Label>
                <div className="flex gap-2">
                    <Input
                        id="food-barcode"
                        inputMode="numeric"
                        autoComplete="off"
                        value={form.data.barcode}
                        onChange={(event) =>
                            form.setData('barcode', event.target.value)
                        }
                    />
                    <Button
                        type="button"
                        variant="outline"
                        aria-label="Scanner le code-barres"
                        onClick={() => setScanningBarcode((value) => !value)}
                    >
                        <ScanBarcode className="size-4" />
                    </Button>
                </div>
                {scanningBarcode && (
                    <BarcodeScanner
                        onDetected={(code) => {
                            form.setData((data) => ({
                                ...data,
                                barcode: code,
                                source: 'scan',
                            }));
                            setScanningBarcode(false);
                        }}
                        onCancel={() => setScanningBarcode(false)}
                    />
                )}
                <InputError message={form.errors.barcode} />
                {form.errors.barcode && form.data.barcode && (
                    <Link
                        href={index.url({ query: { q: form.data.barcode } })}
                        className="text-sm underline"
                    >
                        Voir l’aliment existant
                    </Link>
                )}
            </div>

            <div className="grid grid-cols-2 gap-3">
                {NUTRIENT_FIELDS.map(([column, key, label, max]) => (
                    <div key={column} className="grid content-start gap-2">
                        <Label htmlFor={column}>{label}</Label>
                        <Input
                            id={column}
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min="0"
                            max={max}
                            required={column === 'kcal_per_100g'}
                            value={form.data[column]}
                            onChange={(event) =>
                                edit(column, event.target.value)
                            }
                        />
                        {scanned.has(key) && (
                            <p className="text-xs text-muted-foreground">
                                {SCAN_MARK[scanned.get(key) as ScanMark]}
                            </p>
                        )}
                        <InputError message={form.errors[column]} />
                    </div>
                ))}
            </div>

            {warnings.length > 0 && (
                <Alert>
                    <AlertDescription>
                        <ul className="list-disc space-y-1 pl-4">
                            {warnings.map((warning) => (
                                <li key={warning}>{warning}</li>
                            ))}
                        </ul>
                    </AlertDescription>
                </Alert>
            )}

            {duplicate && (
                <Alert>
                    <AlertDescription className="grid gap-2">
                        <span>{duplicate}</span>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={form.processing}
                            onClick={() => submit(true)}
                        >
                            Créer quand même
                        </Button>
                    </AlertDescription>
                </Alert>
            )}

            <Button type="submit" disabled={form.processing} className="w-full">
                Enregistrer
            </Button>
        </form>
    );
}
