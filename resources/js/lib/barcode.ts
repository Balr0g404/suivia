/** GTIN-8, UPC-A (12), EAN-13 or GTIN-14 with a valid GS1 check digit. */
export function isValidGtin(code: string): boolean {
    if (!/^(\d{8}|\d{12,14})$/.test(code)) {
        return false;
    }

    const digits = code.split('').map(Number);
    const check = digits.pop() as number;
    const sum = digits
        .reverse()
        .reduce(
            (total, digit, index) => total + digit * (index % 2 === 0 ? 3 : 1),
            0,
        );

    return (10 - (sum % 10)) % 10 === check;
}

/** A scanned or typed code, trimmed, only when it is a valid GTIN. */
export function acceptCode(raw: string): string | null {
    const code = raw.trim();

    return isValidGtin(code) ? code : null;
}
