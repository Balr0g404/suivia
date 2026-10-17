import type { LabelKey } from '@/lib/nutrition-label';
import type { Box, OcrItem } from '@/lib/ocr/engine/types';
import { columnBasis, type ColumnBasis } from './columns';
import { keywordMatch, normalize } from './keywords';

export type Unit = '' | 'g' | 'mg' | 'kcal' | 'kj';

/** One number found in an item, with its approximate position inside the item's box. */
export type Token = {
    raw: string;
    unit: Unit;
    lessThan: boolean;
    box: Box;
    /** The item held this number alone, so its position is trustworthy (a line with several numbers is guessed). */
    solo: boolean;
    /** Index of the OCR item the number came from (set by the caller of splitItem). */
    item: number;
};

export type LabelCell = {
    text: string;
    key: LabelKey;
    box: Box;
    score: number;
};

export type HeaderSegment = { text: string; box: Box; basis: ColumnBasis };

export type SplitItem = {
    label: LabelCell | null;
    tokens: Token[];
    headers: HeaderSegment[];
};

const TOKEN =
    /(<\s*)?(?<![a-z0-9])([0-9oil|][0-9oil|.,]*)\s*(mg|kcal|keal|kcai|kca1|kj|kd|ml|g|%)?(?![a-z0-9])/gi;
const HEADER_WORD =
    /(?:^|[\s(/])(?:pour|per|par|pro|pr)\s*(?:\d|portion|portie|:)|portion|portie/;

/** The part of a box covering characters [from, to) of an item's text, assuming even character widths. */
function slice(box: Box, length: number, from: number, to: number): Box {
    const width = box.x1 - box.x0;

    return {
        x0: box.x0 + (width * from) / length,
        x1: box.x0 + (width * to) / length,
        y0: box.y0,
        y1: box.y1,
    };
}

function unitOf(raw: string | undefined): Unit | 'ml' | '%' {
    const unit = (raw ?? '').toLowerCase();

    if (unit === '') return '';
    if (/^k[ce][a-z1]{2,3}$/.test(unit) && unit !== 'kj' && unit !== 'kd')
        return 'kcal';
    if (unit === 'kj' || unit === 'kd') return 'kj';

    return unit as Unit | 'ml' | '%';
}

/**
 * Splits an OCR line into what it is made of: header phrases ("pour 100 g", "par portion (30 g)"), numeric
 * tokens, and the label text left once the numbers are taken out.
 */
export function splitItem(item: OcrItem): SplitItem {
    const text = normalize(item.text);
    const length = Math.max(1, text.length);
    const headers: HeaderSegment[] = [];
    const isHeader =
        text.length <= 60 && (HEADER_WORD.test(text) || /\d\s*ml/.test(text));

    if (isHeader) {
        const parts = [
            ...text.matchAll(
                /[^/]+?(?=\s*\/\s*|\s{2,}|(?=\b(?:pour|par|per|pro|pr)\s+(?:\d|portion))|$)/g,
            ),
        ];

        for (const part of parts) {
            const segment = part[0].trim();
            const basis = columnBasis(segment);

            if (basis.kind === 'other') continue;

            // "100 ml330 ml" glues several headers: cut them apart.
            const glued = [...segment.matchAll(/\d+(?:[.,]\d+)?\s*(?:ml|g)/g)];
            const pieces =
                glued.length > 1 && !/pour|per|par|pro|pr\b/.test(segment)
                    ? glued.map((m) => [m[0], m.index ?? 0] as const)
                    : [[segment, part.index ?? 0] as const];

            for (const [piece, offset] of pieces) {
                headers.push({
                    text: piece,
                    box: slice(item.box, length, offset, offset + piece.length),
                    basis: columnBasis(piece),
                });
            }
        }

        if (headers.length > 0) return { label: null, tokens: [], headers };
    }

    const tokens: Token[] = [];
    let label = '';
    let cursor = 0;

    for (const match of text.matchAll(TOKEN)) {
        const raw = match[2];
        const unit = unitOf(match[3]);
        const bare = /^[oil|]+$/i.test(raw);

        if (
            (!/\d/.test(raw) && !(bare && unit === 'g' && /^o+$/i.test(raw))) ||
            unit === '%' ||
            unit === 'ml'
        )
            continue;

        const index = match.index ?? 0;
        label += text.slice(cursor, index);
        cursor = index + match[0].length;
        tokens.push({
            raw: /^o+$/i.test(raw) ? '0' : raw,
            unit,
            lessThan: Boolean(match[1]),
            box: slice(item.box, length, index, index + match[0].length),
            solo: false,
            item: 0,
        });
    }

    for (const token of tokens) token.solo = tokens.length === 1;

    label += text.slice(cursor);
    const match = keywordMatch(label);
    const labelEnd =
        tokens.length > 0
            ? Math.min(...tokens.map((token) => token.box.x0))
            : item.box.x1;

    return {
        label: match
            ? {
                  text: label.trim(),
                  key: match.key,
                  score: match.score,
                  box: {
                      ...item.box,
                      x1: Math.max(
                          item.box.x0 + 4,
                          Math.min(item.box.x1, labelEnd),
                      ),
                  },
              }
            : null,
        tokens,
        headers,
    };
}
