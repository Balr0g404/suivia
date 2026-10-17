import { ScanBarcode } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { acceptCode } from '@/lib/barcode';

type Props = {
    onDetected: (code: string) => void;
    onCancel?: () => void;
};

type Detector = {
    detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
};

const FORMATS = ['ean_13', 'ean_8', 'upc_a'] as const;

async function createDetector(): Promise<Detector> {
    const native = (
        window as unknown as {
            BarcodeDetector?: new (options: { formats: string[] }) => Detector;
        }
    ).BarcodeDetector;

    if (native) {
        return new native({ formats: [...FORMATS] });
    }

    const { BarcodeDetector, setZXingModuleOverrides } =
        await import('barcode-detector/ponyfill');
    setZXingModuleOverrides({
        locateFile: (path: string, prefix: string) =>
            path.endsWith('.wasm') ? '/ocr/zxing_reader.wasm' : prefix + path,
    });

    return new BarcodeDetector({ formats: [...FORMATS] });
}

export function BarcodeScanner({ onDetected, onCancel }: Props) {
    const video = useRef<HTMLVideoElement>(null);
    const detected = useRef(onDetected);
    detected.current = onDetected;
    const [error, setError] = useState<string | null>(null);
    const [typed, setTyped] = useState('');
    const [typedError, setTypedError] = useState(false);

    useEffect(() => {
        let stopped = false;
        let stream: MediaStream | null = null;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const start = async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: 'environment' } },
                });
                if (stopped || video.current === null) {
                    return;
                }
                video.current.srcObject = stream;
                await video.current.play();

                const detector = await createDetector();
                const tick = async () => {
                    if (stopped || video.current === null) {
                        return;
                    }
                    const found = await detector
                        .detect(video.current)
                        .catch(() => []);
                    const code = found
                        .map((item) => acceptCode(item.rawValue))
                        .find((value) => value !== null);

                    if (code) {
                        detected.current(code);

                        return;
                    }
                    timer = setTimeout(tick, 250);
                };
                void tick();
            } catch {
                setError(
                    "La caméra n'est pas disponible. Saisissez le code à la main.",
                );
            }
        };

        void start();

        return () => {
            stopped = true;
            clearTimeout(timer);
            stream?.getTracks().forEach((track) => track.stop());
        };
    }, []);

    const submitTyped = () => {
        const code = acceptCode(typed);

        if (code) {
            onDetected(code);
        } else {
            setTypedError(true);
        }
    };

    return (
        <div className="grid gap-3">
            {error ? (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            ) : (
                <video
                    ref={video}
                    muted
                    playsInline
                    className="aspect-[4/3] w-full rounded-lg bg-muted object-cover"
                    aria-label="Aperçu de la caméra"
                />
            )}
            <div className="grid gap-1.5">
                <label htmlFor="barcode-typed" className="text-sm font-medium">
                    Ou saisissez le code
                </label>
                <div className="flex gap-2">
                    <Input
                        id="barcode-typed"
                        inputMode="numeric"
                        autoComplete="off"
                        value={typed}
                        onChange={(event) => {
                            setTyped(event.target.value);
                            setTypedError(false);
                        }}
                        aria-invalid={typedError}
                    />
                    <Button type="button" onClick={submitTyped}>
                        <ScanBarcode className="size-4" />
                        Valider
                    </Button>
                </div>
                {typedError && (
                    <p role="alert" className="text-sm text-destructive">
                        Code-barres invalide.
                    </p>
                )}
            </div>
            {onCancel && (
                <Button type="button" variant="ghost" onClick={onCancel}>
                    Annuler
                </Button>
            )}
        </div>
    );
}
