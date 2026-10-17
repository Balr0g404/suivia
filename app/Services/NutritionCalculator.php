<?php

namespace App\Services;

use App\Enums\Nutrient;
use App\Models\FoodEntry;

class NutritionCalculator
{
    public static function amount(float|string $quantityG, float|string|null $per100g): ?float
    {
        if ($per100g === null) {
            return null;
        }

        return round((float) $quantityG * (float) $per100g / 100, 2);
    }

    /**
     * Amounts for the entry's quantity: kcal plus one key per nutrient (protein, carbs, sugars, fat, saturated_fat, fiber, salt).
     *
     * @return array<string, ?float>
     */
    public static function forEntry(FoodEntry $entry): array
    {
        $amounts = ['kcal' => self::amount($entry->quantity_g, $entry->kcal_per_100g)];

        foreach (Nutrient::cases() as $nutrient) {
            $amounts[$nutrient->value] = self::amount($entry->quantity_g, $entry->{$nutrient->column()});
        }

        return $amounts;
    }
}
