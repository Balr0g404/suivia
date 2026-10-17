#!/usr/bin/env node
// Replays the real label-reading pipeline on the reference photos in headless Chromium and scores it
// against the hand-checked values. Photos stay out of Git (.ocr-bench/photos). See README.md.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    readdirSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { rolldown } from 'rolldown';
import { scoreLabel, summarize } from '../../resources/js/lib/ocr/scoring.ts';

const root = resolve(new URL('../..', import.meta.url).pathname);
const args = process.argv.slice(2);
const option = (name, fallback) => {
    const at = args.indexOf(`--${name}`);

    return at >= 0 && args[at + 1] && !args[at + 1].startsWith('--')
        ? args[at + 1]
        : fallback;
};
const photosDir = resolve(root, option('photos', '.ocr-bench/photos'));
const engine = option('engine', 'paddle');
const ids = option('ids', '').split(',').filter(Boolean);
const saveItems = option('save-items', '');
const jsonOut = option('json', '');
const truthFile = join(
    root,
    'resources/js/lib/fixtures/ocr/truth.json',
);
const truth = JSON.parse(readFileSync(truthFile, 'utf8')).truth;

if (!existsSync(photosDir)) {
    console.error(
        `Photos introuvables : ${photosDir} (voir scripts/ocr-bench/README.md)`,
    );
    process.exit(1);
}

function chromePath() {
    if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
    const base = join(homedir(), '.cache/ms-playwright');
    const dirs = existsSync(base)
        ? readdirSync(base)
              .filter((d) => d.startsWith('chromium-'))
              .sort()
        : [];
    const found = dirs
        .map((d) => join(base, d, 'chrome-linux64/chrome'))
        .filter(existsSync)
        .pop();
    if (!found)
        throw new Error('Chromium introuvable : définissez CHROME_PATH');

    return found;
}

const work = mkdtempSync(join(tmpdir(), 'ocr-bench-'));
const bundle = await rolldown({
    input: {
        page: join(root, 'scripts/ocr-bench/page.ts'),
        worker: join(root, 'resources/js/lib/ocr/engine/worker.ts'),
    },
    resolve: { alias: { '@': join(root, 'resources/js') } },
    platform: 'browser',
    logLevel: 'silent',
});
await bundle.write({
    dir: join(work, 'bundle'),
    format: 'esm',
    entryFileNames: '[name].js',
    chunkFileNames: '[name].js',
});

const mime = {
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.wasm': 'application/wasm',
    '.jpg': 'image/jpeg',
    '.html': 'text/html',
    '.gz': 'application/gzip',
    '.onnx': 'application/octet-stream',
    '.json': 'application/json',
    '.txt': 'text/plain',
};
const mounts = {
    '/bundle/': join(work, 'bundle'),
    '/ocr/': join(root, 'public/ocr'),
    '/photos/': photosDir,
};
const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://x').pathname;
    if (url === '/') {
        response.setHeader('content-type', 'text/html');
        return response.end(
            '<!doctype html><meta charset="utf-8"><script type="module" src="/bundle/page.js"></script>',
        );
    }
    for (const [prefix, dir] of Object.entries(mounts)) {
        if (url.startsWith(prefix)) {
            const file = join(
                dir,
                decodeURIComponent(url.slice(prefix.length)),
            );
            if (file.startsWith(dir) && existsSync(file)) {
                response.setHeader(
                    'content-type',
                    mime[extname(file)] ?? 'application/octet-stream',
                );
                response.setHeader('cache-control', 'no-store');
                return response.end(readFileSync(file));
            }
        }
    }
    response.statusCode = 404;
    response.end();
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;

const debugPort = 19400 + Math.floor(Math.random() * 400);
const chrome = spawn(
    chromePath(),
    [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${join(work, 'profile')}`,
        `--remote-debugging-port=${debugPort}`,
    ],
    { stdio: 'ignore' },
);
await new Promise((done) => setTimeout(done, 2500));
const target = await (
    await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, {
        method: 'PUT',
    })
).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((done) => (socket.onopen = done));
let counter = 0;
const pending = new Map();
const issues = [];
socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id && pending.has(message.id))
        return pending.get(message.id)(message);
    if (message.method === 'Runtime.exceptionThrown')
        issues.push(
            message.params.exceptionDetails.exception?.description ??
                message.params.exceptionDetails.text,
        );
    if (
        message.method === 'Log.entryAdded' &&
        message.params.entry.level === 'error' &&
        !/favicon/.test(message.params.entry.url ?? '')
    )
        issues.push(message.params.entry.text);
};
const send = (method, params = {}) =>
    new Promise((done) => {
        const id = ++counter;
        pending.set(id, done);
        socket.send(JSON.stringify({ id, method, params }));
    });
for (const domain of ['Runtime', 'Log', 'Page']) await send(`${domain}.enable`);
await send('Page.navigate', { url: origin });
for (let i = 0; i < 100; i++) {
    const ready = await send('Runtime.evaluate', {
        expression: '!!window.__bench',
        returnByValue: true,
    });
    if (ready.result?.result?.value) break;
    await new Promise((done) => setTimeout(done, 200));
}

const photos = readdirSync(photosDir)
    .filter((f) => f.endsWith('.jpg'))
    .map((f) => f.replace('.jpg', ''))
    .sort()
    .filter((id) => ids.length === 0 || ids.includes(id));
const scores = [];
let recallHit = 0;
let recallTotal = 0;
const out = {};
let totalMs = 0;
for (const id of photos) {
    const reply = await send('Runtime.evaluate', {
        expression: `window.__bench.readPhoto('/photos/${id}.jpg', '${engine}')`,
        awaitPromise: true,
        returnByValue: true,
    });
    if (reply.result.exceptionDetails) {
        console.log(
            id,
            'ERREUR',
            reply.result.exceptionDetails.exception?.description ??
                reply.result.exceptionDetails.text,
        );
        continue;
    }
    const { parsed, items, ms, passes } = reply.result.result.value;
    totalMs += ms;
    out[id] = { parsed, ms };
    if (saveItems && items) {
        mkdirSync(resolve(root, saveItems), { recursive: true });
        const compact = items.map(({ text, box, confidence }) => ({
            text,
            box: {
                x0: Math.round(box.x0),
                y0: Math.round(box.y0),
                x1: Math.round(box.x1),
                y1: Math.round(box.y1),
            },
            confidence: Math.round(confidence * 100) / 100,
        }));
        writeFileSync(
            join(resolve(root, saveItems), `${id}.items.json`),
            JSON.stringify(compact),
        );
    }
    if (!truth[id]) continue;
    if (items) {
        const numbers = new Set(
            [
                ...items
                    .map((item) => item.text)
                    .join('\n')
                    .replace(/,/g, '.')
                    .matchAll(/\d+(?:\.\d+)?/g),
            ].map((m) => Number(m[0])),
        );
        for (const [key, value] of Object.entries(truth[id])) {
            if (key !== 'kcal' && value === 0) continue;
            recallTotal++;
            if (numbers.has(value)) recallHit++;
        }
    }
    const score = scoreLabel(parsed, truth[id]);
    scores.push(score);
    const bits = [
        ...score.wrong.map((k) => `${k}:${parsed.values[k]}≠${truth[id][k]}`),
        ...score.extra.map((k) => `${k}:EXTRA ${parsed.values[k]}`),
        ...score.missing.map((k) => `${k}:- (${truth[id][k]})`),
    ];
    console.log(
        id,
        `${String(ms).padStart(5)} ms`,
        `x${passes ?? 1}`,
        bits.length ? bits.join('  ') : 'tout juste',
    );
}
const total = summarize(scores);
console.log(
    `\nTOTAL vérité=${total.total} justes=${total.right} (${total.rightPct} %) fausses=${total.wrong} (${total.wrongPct} %) manquantes=${total.missing} · moyenne ${photos.length ? Math.round(totalMs / photos.length) : 0} ms/photo`,
);
if (recallTotal)
    console.log(
        `Rappel des nombres : ${recallHit}/${recallTotal} (${Math.round((100 * recallHit) / recallTotal)} %)`,
    );
if (issues.length)
    console.log('Problèmes console :', JSON.stringify(issues.slice(0, 5)));
if (jsonOut)
    writeFileSync(
        resolve(root, jsonOut),
        JSON.stringify({ engine, total, results: out }, null, 1),
    );

chrome.kill();
server.close();
rmSync(work, { recursive: true, force: true });
process.exit(0);
