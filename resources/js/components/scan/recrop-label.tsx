import { Crop } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CropLabel } from '@/components/scan/crop-label';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { ParsedLabel } from '@/lib/nutrition-label';
import type { Box } from '@/lib/ocr/engine/types';
import type { ScanPhoto } from '@/lib/ocr/scan-label';

type Props = {
    photo: ScanPhoto;
    onResult: (parsed: ParsedLabel, photo: ScanPhoto) => void;
};

/** "Mal lu ? Recadrer sur le tableau": read the same photo again on a region chosen by hand. */
export function RecropLabel({ photo, onResult }: Props) {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const controller = useRef<AbortController | null>(null);

    useEffect(() => () => controller.current?.abort(), []);

    const close = () => {
        controller.current?.abort();
        setOpen(false);
    };

    const reread = async (region: Box) => {
        setBusy(true);
        setError(null);
        controller.current = new AbortController();

        try {
            const { scanLabel } = await import('@/lib/ocr/scan-label');
            const result = await scanLabel(photo.image, {
                region,
                signal: controller.current.signal,
            });

            if (result.parsed.found.length === 0) {
                setError(
                    'Aucune valeur reconnue dans cette zone : ajustez le rectangle.',
                );
            } else {
                onResult(result.parsed, { ...photo, region });
                setOpen(false);
            }
        } catch {
            if (!controller.current?.signal.aborted)
                setError('La lecture de cette zone a échoué.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Button
                type="button"
                variant="link"
                className="h-auto justify-start gap-1.5 p-0 text-sm"
                data-test="recrop"
                onClick={() => setOpen(true)}
            >
                <Crop className="size-4" /> Mal lu ? Recadrer sur le tableau
            </Button>
            <Dialog
                open={open}
                onOpenChange={(next) => (next ? setOpen(true) : close())}
            >
                <DialogContent className="max-h-[92dvh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Recadrer sur le tableau</DialogTitle>
                        <DialogDescription>
                            La zone choisie est relue en pleine résolution.
                        </DialogDescription>
                    </DialogHeader>
                    {open && (
                        <CropLabel
                            image={photo.image}
                            size={photo.size}
                            initial={photo.region}
                            busy={busy}
                            onConfirm={(region) => void reread(region)}
                            onCancel={close}
                        />
                    )}
                    {error && (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
