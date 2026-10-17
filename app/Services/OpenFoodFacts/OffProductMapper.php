<?php

namespace App\Services\OpenFoodFacts;

class OffProductMapper
{
    /** Open Food Facts nutriment key (per 100 g) => food column. */
    private const NUTRIMENTS = [
        'proteins_100g' => 'protein_per_100g',
        'carbohydrates_100g' => 'carbs_per_100g',
        'sugars_100g' => 'sugars_per_100g',
        'fat_100g' => 'fat_per_100g',
        'saturated-fat_100g' => 'saturated_fat_per_100g',
        'fiber_100g' => 'fiber_per_100g',
        'salt_100g' => 'salt_per_100g',
    ];

    /**
     * @param  array<string, mixed>  $product  A product as returned by the Open Food Facts API.
     * @return array<string, mixed>
     */
    public function toFood(array $product): array
    {
        $nutriments = (array) ($product['nutriments'] ?? []);
        $brand = trim(explode(',', (string) ($product['brands'] ?? ''))[0]);

        $food = [
            'name' => (string) ($product['product_name'] ?? $product['generic_name'] ?? ''),
            'brand' => $brand === '' ? null : $brand,
            'barcode' => (string) ($product['code'] ?? ''),
            'source' => 'off',
            'kcal_per_100g' => $this->kcal($nutriments),
        ];

        foreach (self::NUTRIMENTS as $key => $column) {
            $food[$column] = $this->number($nutriments[$key] ?? null);
        }

        return $food;
    }

    /**
     * @param  array<string, mixed>  $nutriments
     */
    private function kcal(array $nutriments): ?float
    {
        $kcal = $this->number($nutriments['energy-kcal_100g'] ?? null);

        if ($kcal !== null) {
            return $kcal;
        }

        $kilojoules = $this->number($nutriments['energy_100g'] ?? null);

        return $kilojoules === null ? null : round($kilojoules / 4.184);
    }

    private function number(mixed $value): ?float
    {
        return is_int($value) || is_float($value) || (is_string($value) && is_numeric($value))
            ? round((float) $value, 2)
            : null;
    }
}
