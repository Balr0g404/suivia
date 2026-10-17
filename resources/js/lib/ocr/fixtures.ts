import { readFileSync } from 'node:fs';
import type { OcrItem } from './engine/types';
import type { TruthValues } from './scoring';

const DIR = 'resources/js/lib/fixtures/ocr';

export type Fixture = {
    id: string;
    items: OcrItem[];
    truth: TruthValues;
    description: string;
};

/** The recorded PaddleOCR output and the hand-checked values of each reference photo (test helper, Node only). */
export function loadFixtures(): Fixture[] {
    const { truth, photos } = JSON.parse(
        readFileSync(`${DIR}/truth.json`, 'utf8'),
    ) as {
        truth: Record<string, TruthValues>;
        photos: Record<string, string>;
    };

    return Object.keys(truth)
        .sort()
        .map((id) => ({
            id,
            items: JSON.parse(
                readFileSync(`${DIR}/${id}.items.json`, 'utf8'),
            ) as OcrItem[],
            truth: truth[id],
            description: photos[id],
        }));
}
