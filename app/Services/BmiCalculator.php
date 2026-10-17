<?php

namespace App\Services;

class BmiCalculator
{
    public static function bmi(float $weightKg, int $heightCm): float
    {
        $meters = $heightCm / 100;

        return round($weightKg / ($meters * $meters), 1);
    }

    /** Category of a BMI value, decided on the value rounded to one decimal. */
    public static function category(float $bmi): string
    {
        $rounded = round($bmi, 1);

        return match (true) {
            $rounded < 18.5 => 'underweight',
            $rounded < 25.0 => 'normal',
            $rounded < 30.0 => 'overweight',
            $rounded < 35.0 => 'obese_1',
            $rounded < 40.0 => 'obese_2',
            default => 'obese_3',
        };
    }

    public static function label(string $category): string
    {
        return match ($category) {
            'underweight' => 'Insuffisance pondérale',
            'normal' => 'Corpulence normale',
            'overweight' => 'Surpoids',
            'obese_1' => 'Obésité modérée',
            'obese_2' => 'Obésité sévère',
            default => 'Obésité massive',
        };
    }

    /**
     * @return array{value: float, category: string, label: string}|null
     */
    public static function describe(float|string $weightKg, ?int $heightCm): ?array
    {
        if ($heightCm === null) {
            return null;
        }

        $value = self::bmi((float) $weightKg, $heightCm);
        $category = self::category($value);

        return ['value' => $value, 'category' => $category, 'label' => self::label($category)];
    }
}
