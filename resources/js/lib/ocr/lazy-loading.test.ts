import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vite-plus/test';

function sources(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);

        if (statSync(path).isDirectory()) return sources(path);

        return /\.(ts|tsx)$/.test(name) && !name.endsWith('.test.ts')
            ? [path]
            : [];
    });
}

it('only ever imports the heavy scanners dynamically', () => {
    const offenders = sources('resources/js')
        .filter((file) => !file.endsWith('engine/pipeline.ts'))
        .filter((file) =>
            /^\s*import\s[^;]*from\s+['"](tesseract\.js|onnxruntime-web[^'"]*|barcode-detector[^'"]*)['"]/m.test(
                readFileSync(file, 'utf8'),
            ),
        );

    expect(offenders).toEqual([]);
});

it('keeps Tesseract off the same-origin worker blob path (CSP worker-src self)', () => {
    expect(readFileSync('resources/js/lib/ocr/recognize.ts', 'utf8')).toContain(
        'workerBlobURL: false',
    );
});

it('only loads onnxruntime-web inside the web worker pipeline', () => {
    const importers = sources('resources/js').filter((file) =>
        /from\s+['"]onnxruntime-web/.test(readFileSync(file, 'utf8')),
    );

    expect(importers.map((file) => file.replace(/\\/g, '/'))).toEqual([
        'resources/js/lib/ocr/engine/pipeline.ts',
    ]);
});
