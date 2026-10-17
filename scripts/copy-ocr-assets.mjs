// Copies the self-hosted scanner files (Tesseract worker, WASM cores, French/English data, ZXing reader) to public/ocr
// so the browser never contacts a CDN and the production CSP can stay on 'self'.
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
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

console.log(`OCR assets copied to ${target}`);
