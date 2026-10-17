// Copies the self-hosted scanner files (Tesseract worker, WASM cores, French/English data, ZXing reader) to public/ocr
// so the browser never contacts a CDN and the production CSP can stay on 'self'.
import { copyFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'public', 'ocr');
mkdirSync(target, { recursive: true });

const copy = (from, name = from.split('/').pop()) =>
    copyFileSync(join(root, from), join(target, name));

copy('node_modules/tesseract.js/dist/worker.min.js');

const core = 'node_modules/tesseract.js-core';
for (const file of readdirSync(join(root, core))) {
    if (/^tesseract-core.*lstm\.wasm\.js$/.test(file)) {
        copy(`${core}/${file}`);
    }
}

copy('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm');

for (const lang of ['fra', 'eng']) {
    copy(
        `node_modules/@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`,
    );
}

// onnxruntime-web (single thread): the version is in the directory name so the files can be cached for good.
const ortVersion = JSON.parse(
    readFileSync(
        join(root, 'node_modules/onnxruntime-web/package.json'),
        'utf8',
    ),
).version;
const ortTarget = join(target, `ort-${ortVersion}`);
mkdirSync(ortTarget, { recursive: true });
for (const file of [
    'ort-wasm-simd-threaded.wasm',
    'ort-wasm-simd-threaded.mjs',
]) {
    copyFileSync(
        join(root, 'node_modules/onnxruntime-web/dist', file),
        join(ortTarget, file),
    );
}

console.log(`OCR assets copied to ${target}`);
