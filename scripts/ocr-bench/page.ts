// Runs inside Chromium: the bench calls window.__bench.readPhoto(url) for each photo.

declare global {
    interface Window {
        __bench: {
            readPhoto: (
                url: string,
                engine: string,
            ) => Promise<{
                parsed: unknown;
                items?: unknown;
                passes?: number;
                ms: number;
            }>;
        };
    }
}

window.__bench = {
    async readPhoto(url, engine) {
        const blob = await (await fetch(url)).blob();
        const started = performance.now();

        if (engine.startsWith('paddle')) {
            const { scanLabel } = await import('@/lib/ocr/scan-label');
            const refine =
                engine === 'paddle-single'
                    ? 'never'
                    : engine === 'paddle-always'
                      ? 'always'
                      : 'auto';
            const { parsed, items, passes } = await scanLabel(blob, {
                refine,
                keepAlive: true,
                createWorker: () =>
                    new Worker('/bundle/worker.js', { type: 'module' }),
            });

            return {
                parsed,
                items,
                passes,
                ms: Math.round(performance.now() - started),
            };
        }

        throw new Error(`Unknown engine "${engine}"`);
    },
};
