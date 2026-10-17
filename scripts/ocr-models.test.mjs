import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import {
    existsSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { fetchModels } from './lib/fetch-models.mjs';

const manifest = JSON.parse(
    readFileSync(new URL('./ocr-models.json', import.meta.url), 'utf8'),
);
const sha = (data) => createHash('sha256').update(data).digest('hex');

describe('manifest', () => {
    it('pins det, rec and dict to an exact commit with a SHA-256 each', () => {
        expect(manifest.files.map((file) => file.name).sort()).toEqual([
            'det',
            'dict',
            'rec',
        ]);

        for (const file of manifest.files) {
            expect(file.url).toMatch(/\/resolve\/[0-9a-f]{40}\//);
            expect(file.url).not.toContain('/main/');
            expect(file.sha256).toMatch(/^[0-9a-f]{64}$/);
            expect(file.bytes).toBeGreaterThan(0);
        }
    });

    it('stays light', () => {
        const total = manifest.files.reduce((sum, file) => sum + file.bytes, 0);

        expect(total).toBeLessThan(15 * 1024 * 1024);
    });

    it('names its directory after the files, so a changed model changes the URL', () => {
        const expected = `v${sha(manifest.files.map((file) => file.sha256).join('')).slice(0, 10)}`;

        expect(manifest.directory).toBe(expected);
    });
});

describe('fetchModels', () => {
    const cleanup = [];
    afterEach(() => {
        for (const dispose of cleanup.splice(0)) dispose();
    });

    async function serve(files) {
        const server = createServer((request, response) => {
            const body = files[request.url];
            response.statusCode = body ? 200 : 404;
            response.end(body);
        });
        await new Promise((done) => server.listen(0, '127.0.0.1', done));
        cleanup.push(() => server.close());

        return `http://127.0.0.1:${server.address().port}`;
    }

    function tempDir() {
        const dir = mkdtempSync(join(tmpdir(), 'ocr-models-'));
        cleanup.push(() => rmSync(dir, { recursive: true, force: true }));

        return dir;
    }

    const good = Buffer.from('model bytes');
    const entry = (base) => ({
        directory: 'vtest',
        files: [
            {
                name: 'det',
                file: 'det.onnx',
                url: `${base}/det.onnx`,
                sha256: sha(good),
                bytes: good.length,
            },
        ],
    });

    it('downloads a file into the fingerprinted directory', async () => {
        const base = await serve({ '/det.onnx': good });
        const out = tempDir();

        await fetchModels(entry(base), out);

        expect(readFileSync(join(out, 'vtest', 'det.onnx'))).toEqual(good);
    });

    it('rejects a corrupted download and leaves no file behind', async () => {
        const base = await serve({ '/det.onnx': Buffer.from('tampered') });
        const out = tempDir();

        await expect(fetchModels(entry(base), out)).rejects.toThrow(/SHA-256/);
        expect(existsSync(join(out, 'vtest', 'det.onnx'))).toBe(false);
    });

    it('does not download again a file that is already valid', async () => {
        const base = await serve({ '/det.onnx': good });
        const out = tempDir();
        await fetchModels(entry(base), out);
        const first = statSync(join(out, 'vtest', 'det.onnx')).mtimeMs;

        await new Promise((done) => setTimeout(done, 20));
        const dead = entry('http://127.0.0.1:1');
        await fetchModels(dead, out);

        expect(statSync(join(out, 'vtest', 'det.onnx')).mtimeMs).toBe(first);
    });

    it('replaces a file whose content no longer matches', async () => {
        const base = await serve({ '/det.onnx': good });
        const out = tempDir();
        await fetchModels(entry(base), out);
        writeFileSync(join(out, 'vtest', 'det.onnx'), 'rotten');

        await fetchModels(entry(base), out);

        expect(readFileSync(join(out, 'vtest', 'det.onnx'))).toEqual(good);
    });
});
