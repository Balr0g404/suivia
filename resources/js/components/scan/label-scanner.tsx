import { Camera } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { ParsedLabel } from '@/lib/nutrition-label';

type Props = {
    onResult: (parsed: ParsedLabel) => void;
    label?: string;
    /** Same look as the large choice buttons of the add-meal flow. */
    prominent?: boolean;
};

const STAGES = {
    load: 'Chargement du lecteur…',
    detect: 'Détection du tableau…',
    recognize: 'Lecture du tableau…',
} as const;

type Progress = { ratio: number; stage: keyof typeof STAGES };

export function LabelScanner({
    onResult,
    label = 'Photographier le tableau',
    prominent = false,
}: Props) {
    const input = useRef<HTMLInputElement>(null);
    const controller = useRef<AbortController | null>(null);
    const [progress, setProgress] = useState<Progress | null>(null);
    const [error, setError] = useState<string | null>(null);

    const scan = async (file: File) => {
        setError(null);
        setProgress({ ratio: 0, stage: 'load' });
        controller.current = new AbortController();

        try {
            const [{ readLabel, OcrError }, { parseLabelItems }] =
                await Promise.all([
                    import('@/lib/ocr/engine/client'),
                    import('@/lib/label-layout'),
                ]).catch(() => {
                    throw new Error('code');
                });

            try {
                const { items } = await readLabel(file, {
                    signal: controller.current.signal,
                    onProgress: (ratio, stage) => setProgress({ ratio, stage }),
                });
                const parsed = parseLabelItems(items);

                if (parsed.found.length === 0) {
                    setError(
                        parsed.warnings.length > 0
                            ? parsed.warnings.join(' ')
                            : 'Aucune valeur reconnue. Rapprochez-vous, évitez les reflets, ou saisissez à la main.',
                    );
                } else {
                    onResult(parsed);
                }
            } catch (failure) {
                if (
                    failure instanceof OcrError &&
                    failure.code === 'cancelled'
                ) {
                    return;
                }

                setError(
                    failure instanceof OcrError && failure.code === 'wasm'
                        ? 'Ce navigateur ne peut pas lancer la lecture du tableau. Saisissez les valeurs à la main.'
                        : failure instanceof OcrError &&
                            failure.code === 'model'
                          ? 'Le lecteur n’a pas pu être chargé (connexion ?). Réessayez ou saisissez les valeurs à la main.'
                          : 'La lecture a échoué. Vous pouvez saisir les valeurs à la main.',
                );
            }
        } catch {
            setError(
                'La lecture a échoué. Vous pouvez saisir les valeurs à la main.',
            );
        } finally {
            setProgress(null);
            controller.current = null;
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
                    : `${STAGES[progress.stage]} ${Math.round(progress.ratio * 100)} %`}
            </Button>
            {progress !== null && (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-test="label-cancel"
                    onClick={() => controller.current?.abort()}
                >
                    Annuler
                </Button>
            )}
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}
