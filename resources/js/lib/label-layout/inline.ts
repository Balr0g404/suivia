import {
    candidatesOf,
    type Candidate,
    type NutrientKey,
    type Reading,
} from '@/lib/nutrition-label';
import type { OcrItem } from '@/lib/ocr/engine/types';
import { normalize } from './keywords';

const PATTERNS: [NutrientKey, RegExp][] = [
    [
        'saturated_fat',
        /(?:satures?|saturated|saturates|verzadigde|gesattigte)\D{0,25}?(<?)\s*((?:[0-9]|o(?=[0-9.,]))[0-9o.,]*)\s*(mg|g)?/,
    ],
    [
        'sugars',
        /(?:sucres?|sugars?|suikers|zucker)\D{0,12}?(<?)\s*((?:[0-9]|o(?=[0-9.,]))[0-9o.,]*)\s*(mg|g)?/,
    ],
    [
        'fiber',
        /(?:fibres?|fiber|vezels|ballaststoffe)\D{0,25}?(<?)\s*((?:[0-9]|o(?=[0-9.,]))[0-9o.,]*)\s*(mg|g)?/,
    ],
    [
        'fat',
        /(?:grasses|lipides|\bfat\b|vetten|\bfett\b)\D{0,12}?(<?)\s*((?:[0-9]|o(?=[0-9.,]))[0-9o.,]*)\s*(mg|g)?/,
    ],
    [
        'carbs',
        /(?:glucides|carbohydrates?|koolhydraten|kohlenhydrate)\D{0,12}?(<?)\s*((?:[0-9]|o(?=[0-9.,]))[0-9o.,]*)\s*(mg|g)?/,
    ],
    [
        'protein',
        /(?:proteines?|protein|eiwitten|eiweiss)\D{0,12}?(<?)\s*((?:[0-9]|o(?=[0-9.,]))[0-9o.,]*)\s*(mg|g)?/,
    ],
    [
        'salt',
        /(?:\bsel\b|\bsalt\b|\bzout\b|\bsalz\b)\D{0,12}?(<?)\s*((?:[0-9]|o(?=[0-9.,]))[0-9o.,]*)\s*(mg|g)?/,
    ],
];

/** Running text such as "Matières grasses: 24g; dont acides gras saturés: 17g; ..." (no table). */
export function readInline(items: OcrItem[]): Reading | null {
    const text = normalize(
        [...items]
            .sort((a, b) => a.box.y0 - b.box.y0 || a.box.x0 - b.box.x0)
            .map((item) => item.text)
            .join(' '),
    );
    const kcalMatch = /(\d{2,4})\s*k[ce][a-z1]{1,3}\b/.exec(text);
    const reading: Reading = {
        seen: new Set(),
        belowLimit: new Set(),
        basis: /100\s*g/.test(text) ? '100g' : 'unknown',
        candidates: {},
    };

    if (kcalMatch) reading.kcal = Number(kcalMatch[1]);

    for (const [key, pattern] of PATTERNS) {
        const match = pattern.exec(text);

        if (!match) continue;

        reading.seen.add(key);

        if (match[1] === '<') {
            reading.belowLimit?.add(key);
            continue;
        }

        const raw = match[2].replace(/o/g, '0').replace(/[.,]+$/, '');
        const options: Candidate[] = candidatesOf(
            key,
            raw,
            match[3] ?? '',
            reading.kcal !== undefined,
        );

        if (options.length > 0) reading.candidates[key] = options;
    }

    return Object.keys(reading.candidates).length >= 2 ? reading : null;
}
