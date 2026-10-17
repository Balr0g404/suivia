<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class Gtin implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! self::isValid($value)) {
            $fail('Code-barres invalide.');
        }
    }

    /**
     * GTIN-8, UPC-A (12), EAN-13 or GTIN-14 with a valid GS1 check digit.
     */
    public static function isValid(string $code): bool
    {
        if (preg_match('/^\d{8}$|^\d{12,14}$/', $code) !== 1) {
            return false;
        }

        $digits = array_map('intval', str_split($code));
        $check = array_pop($digits);
        $sum = 0;

        foreach (array_reverse($digits) as $index => $digit) {
            $sum += $digit * ($index % 2 === 0 ? 3 : 1);
        }

        return (10 - $sum % 10) % 10 === $check;
    }
}
