import { Camera } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { parseNutritionLabels } from '@/lib/nutrition-label';
import type { ParsedLabel } from '@/lib/nutrition-label';

type Props = {
    onResult: (parsed: ParsedLabel) => void;
    label?: string;
    /** Same look as the large choice buttons of the add-meal flow. */
    prominent?: boolean;
};

export function LabelScanner({
    onResult,
    label = 'Photographier le tableau',
    prominent = false,
}: Props) {
    const input = useRef<HTMLInputElement>(null);
    const [progress, setProgress] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const scan = async (file: File) => {
        setError(null);
        setProgress(0);

        try {
            const { recognizeLabel } = await import('@/lib/ocr/recognize');
            const texts = await recognizeLabel(file, setProgress);
            const parsed = parseNutritionLabels(texts);

            if (parsed.found.length === 0) {
                setError(
                    'Aucune valeur reconnue. Rapprochez-vous, évitez les reflets, ou saisissez à la main.',
                );
            } else {
                onResult(parsed);
            }
        } catch {
            setError(
                'La lecture a échoué. Vous pouvez saisir les valeurs à la main.',
            );
        } finally {
            setProgress(null);
        }
    };

    return (
        <div className="grid gap-2">
            <input
                ref={input}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                data-test="label-file"
                onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';

                    if (file) {
                        void scan(file);
                    }
                }}
            />
            <Button
                type="button"
                variant="outline"
                className={prominent ? 'h-14 justify-start gap-3' : undefined}
                disabled={progress !== null}
                onClick={() => input.current?.click()}
            >
                {progress === null ? (
                    <Camera className={prominent ? 'size-5' : 'size-4'} />
                ) : (
                    <Spinner />
                )}
                {progress === null
                    ? label
                    : `Lecture du tableau… ${Math.round(progress * 100)} %`}
            </Button>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}
