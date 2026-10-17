/** A value printed per portion, expressed for 100 g (or 100 ml), rounded to two decimals. */
export function toPer100(value: number, portionSize: number): number {
    return Math.round(((value * 100) / portionSize) * 100) / 100;
}
