#!/usr/bin/env node
// Verifies WCAG AA contrast for the Ocean palette declared in resources/css/app.css.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const css = readFileSync(
    join(
        dirname(fileURLToPath(import.meta.url)),
        '..',
        'resources/css/app.css',
    ),
    'utf8',
);

function block(selector) {
    const start = css.indexOf(`${selector} {`);
    if (start === -1) throw new Error(`Bloc ${selector} introuvable`);
    const end = css.indexOf('}', start);
    const vars = {};
    for (const m of css.slice(start, end).matchAll(/--([\w-]+):\s*([^;]+);/g)) {
        vars[m[1]] = m[2].trim();
    }
    return vars;
}

const clamp = (v) => Math.min(1, Math.max(0, v));

function toLinear(value) {
    const m = value.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/);
    if (!m) throw new Error(`Valeur oklch attendue, reçu « ${value} »`);
    const [L, C, h] = [
        Number(m[1]),
        Number(m[2]),
        (Number(m[3]) * Math.PI) / 180,
    ];
    const a = C * Math.cos(h);
    const b = C * Math.sin(h);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;

    return [
        4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s,
    ].map(clamp);
}

const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function ratio(a, b) {
    const x = luminance(toLinear(a));
    const y = luminance(toLinear(b));

    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// [foreground token, background token, minimum ratio]
const PAIRS = [
    ['foreground', 'background', 4.5],
    ['card-foreground', 'card', 4.5],
    ['popover-foreground', 'popover', 4.5],
    ['primary-foreground', 'primary', 4.5],
    ['secondary-foreground', 'secondary', 4.5],
    ['accent-foreground', 'accent', 4.5],
    ['muted-foreground', 'background', 4.5],
    ['muted-foreground', 'muted', 4.5],
    ['muted-foreground', 'card', 4.5],
    ['primary', 'background', 4.5],
    ['primary', 'card', 4.5],
    ['destructive', 'card', 4.5],
    ['budget-under', 'card', 4.5],
    ['budget-near', 'card', 4.5],
    ['budget-over', 'card', 4.5],
    ['budget-under', 'muted', 3],
    ['budget-near', 'muted', 3],
    ['budget-over', 'muted', 3],
    ['ring', 'background', 3],
    ['sidebar-foreground', 'sidebar', 4.5],
    ['sidebar-primary-foreground', 'sidebar-primary', 4.5],
    ['sidebar-accent-foreground', 'sidebar-accent', 4.5],
    ['ocean-foreground', 'ocean-from', 4.5],
    ['ocean-foreground', 'ocean-to', 4.5],
];

let failures = 0;

for (const [mode, selector] of [
    ['clair', ':root'],
    ['sombre', '.dark'],
]) {
    const vars = {
        ...block(':root'),
        ...(selector === '.dark' ? block('.dark') : {}),
    };

    for (const [fg, bg, min] of PAIRS) {
        if (!vars[fg] || !vars[bg]) {
            console.error(`MANQUE ${mode} ${fg} / ${bg} : variable absente`);
            failures++;
            continue;
        }
        const value = ratio(vars[fg], vars[bg]);
        const ok = value >= min;
        if (!ok) failures++;
        console.log(
            `${ok ? 'ok    ' : 'ECHEC '} ${mode.padEnd(6)} ${fg} / ${bg} ${value.toFixed(2)} (min ${min})`,
        );
    }
}

if (failures > 0) {
    console.error(`\n${failures} paire(s) en échec.`);
    process.exit(1);
}
console.log('\nToutes les paires respectent WCAG AA.');
