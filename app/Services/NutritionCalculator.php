<?php

namespace App\Services;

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
     * @return array{kcal: ?float, protein: ?float, carbs: ?float, fat: ?float}
     */
    public static function forEntry(FoodEntry $entry): array
    {
        return [
            'kcal' => self::amount($entry->quantity_g, $entry->kcal_per_100g),
            'protein' => self::amount($entry->quantity_g, $entry->protein_per_100g),
            'carbs' => self::amount($entry->quantity_g, $entry->carbs_per_100g),
            'fat' => self::amount($entry->quantity_g, $entry->fat_per_100g),
        ];
    }
}
