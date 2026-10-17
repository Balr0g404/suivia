// Runs inside Chromium: the bench calls window.__bench.readPhoto(url) for each photo.
import { parseNutritionLabels } from '@/lib/nutrition-label';

declare global {
    interface Window {
        __bench: {
            readPhoto: (
                url: string,
                engine: string,
            ) => Promise<{ parsed: unknown; items?: unknown; ms: number }>;
        };
    }
}

window.__bench = {
    async readPhoto(url, engine) {
        const blob = await (await fetch(url)).blob();
        const started = performance.now();

        if (engine === 'tesseract') {
            const { recognizeLabel } = await import('@/lib/ocr/recognize');
            const parsed = parseNutritionLabels(await recognizeLabel(blob));

            return { parsed, ms: Math.round(performance.now() - started) };
        }

        if (engine === 'paddle') {
            const { readLabel } = await import('@/lib/ocr/engine/client');
            const { parseLabelItems } = await import('@/lib/label-layout');
            const { items } = await readLabel(blob, {
                keepAlive: true,
                createWorker: () =>
                    new Worker('/bundle/worker.js', { type: 'module' }),
            });
            const parsed = parseLabelItems(items);

            return {
                parsed,
                items,
                ms: Math.round(performance.now() - started),
            };
        }

        throw new Error(`Unknown engine "${engine}"`);
    },
};
