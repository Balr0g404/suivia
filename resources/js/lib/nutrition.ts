/** Same rounding as the server: round(quantity × per100g ÷ 100, 2). */
export function amount(quantity: number, per100g: number): number {
    return Math.round(quantity * per100g) / 100;
}

export function formatNumber(value: number, digits = 0): string {
    return new Intl.NumberFormat('fr-FR', {
        maximumFractionDigits: digits,
    }).format(value);
}
