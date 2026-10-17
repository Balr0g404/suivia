/** Width of a recognition crop: height 48, width in proportion to the box, bounded. */
export function recognitionWidth(
    boxWidth: number,
    boxHeight: number,
    height = 48,
    max = 2400,
): number {
    return Math.min(
        max,
        Math.max(16, Math.round((height * boxWidth) / boxHeight)),
    );
}

/** The recognizer's character table: blank first, then the dictionary file lines, then the space. */
export function buildDictionary(dictFile: string): string[] {
    const lines = dictFile.split('\n');
    if (lines[lines.length - 1] === '') lines.pop();

    return ['blank', ...lines, ' '];
}

/**
 * Greedy CTC decoding of one line: repeats are merged, blanks (class 0) dropped. The confidence is the
 * mean probability of the steps that produced a character.
 */
export function decodeCtc(
    probabilities: Float32Array,
    steps: number,
    classes: number,
    dictionary: string[],
): { text: string; confidence: number } {
    let text = '';
    let previous = 0;
    let total = 0;
    let kept = 0;

    for (let step = 0; step < steps; step++) {
        let best = 0;
        let bestValue = -Infinity;

        for (let c = 0; c < classes; c++) {
            const value = probabilities[step * classes + c];
            if (value > bestValue) {
                bestValue = value;
                best = c;
            }
        }

        if (best !== 0 && best !== previous) {
            text += dictionary[best] ?? '';
            total += bestValue;
            kept++;
        }
        previous = best;
    }

    return { text, confidence: kept === 0 ? 0 : total / kept };
}
