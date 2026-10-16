const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%&*?-_';

function randomIndex(max: number): number {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);

    return buffer[0] % max;
}

const pick = (set: string): string => set[randomIndex(set.length)];

/** Strong random password with at least one lowercase, uppercase, digit and symbol. */
export function generatePassword(length = 16): string {
    const all = LOWER + UPPER + DIGITS + SYMBOLS;
    const chars = [pick(LOWER), pick(UPPER), pick(DIGITS), pick(SYMBOLS)];

    while (chars.length < length) {
        chars.push(pick(all));
    }

    for (let i = chars.length - 1; i > 0; i--) {
        const j = randomIndex(i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    return chars.join('');
}
