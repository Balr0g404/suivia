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
            /^\s*import\s[^;]*from\s+['"](onnxruntime-web[^'"]*|barcode-detector[^'"]*)['"]/m.test(
                readFileSync(file, 'utf8'),
            ),
        );

    expect(offenders).toEqual([]);
});

it('runs the reading in a same-origin module worker (CSP worker-src self)', () => {
    const client = readFileSync(
        'resources/js/lib/ocr/engine/client.ts',
        'utf8',
    );

    expect(client).toContain("new URL('./worker.ts', import.meta.url)");
    expect(client).toContain("type: 'module'");
    expect(client).not.toMatch(/blob:|createObjectURL/);
});

it('no longer ships Tesseract', () => {
    const mentions = [
        ...sources('resources/js'),
        'package.json',
        'Dockerfile',
        'scripts/copy-ocr-assets.mjs',
    ].filter(
        (file) =>
            /tesseract/i.test(readFileSync(file, 'utf8')) &&
            !file.endsWith('lazy-loading.test.ts'),
    );

    expect(mentions).toEqual([]);
});

it('only loads onnxruntime-web inside the web worker pipeline', () => {
    const importers = sources('resources/js').filter((file) =>
        /from\s+['"]onnxruntime-web/.test(readFileSync(file, 'utf8')),
    );

    expect(importers.map((file) => file.replace(/\\/g, '/'))).toEqual([
        'resources/js/lib/ocr/engine/pipeline.ts',
    ]);
});
