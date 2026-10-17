// Downloads the PaddleOCR models into public/ocr/models/<fingerprint>/ with a verified SHA-256.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchModels } from './lib/fetch-models.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(
    readFileSync(join(root, 'scripts/ocr-models.json'), 'utf8'),
);

await fetchModels(manifest, join(root, 'public/ocr/models'));
console.log(`OCR models ready in public/ocr/models/${manifest.directory}`);
