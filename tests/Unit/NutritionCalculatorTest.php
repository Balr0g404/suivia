<?php

use App\Models\FoodEntry;
use App\Services\NutritionCalculator;

it('computes quantity times value per 100 g divided by 100', function () {
    expect(NutritionCalculator::amount(150, 250))->toBe(375.0);
});

it('handles decimal quantities and rounds to two decimals', function () {
    expect(NutritionCalculator::amount(33.33, 100))->toBe(33.33)
        ->and(NutritionCalculator::amount(1, 33.333))->toBe(0.33);
});

it('treats zero kcal per 100 g as a valid value', function () {
    expect(NutritionCalculator::amount(500, 0))->toBe(0.0);
});

it('returns null when the value is absent', function () {
    expect(NutritionCalculator::amount(200, null))->toBeNull();
});

it('accepts numeric strings as returned by decimal casts', function () {
    expect(NutritionCalculator::amount('150.00', '250.00'))->toBe(375.0);
});

it('computes all nutrients of an entry and keeps missing macros null', function () {
    $entry = new FoodEntry([
        'quantity_g' => 200,
        'kcal_per_100g' => 120,
        'protein_per_100g' => 10,
        'carbs_per_100g' => 0,
        'fat_per_100g' => null,
        'salt_per_100g' => 1.25,
    ]);

    expect(NutritionCalculator::forEntry($entry))->toBe([
        'kcal' => 240.0,
        'protein' => 20.0,
        'carbs' => 0.0,
        'sugars' => null,
        'fat' => null,
        'saturated_fat' => null,
        'fiber' => null,
        'salt' => 2.5,
    ]);
});
