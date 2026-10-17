<?php

use App\Enums\Nutrient;

it('lists the seven tracked nutrients in display order', function () {
    expect(array_map(fn (Nutrient $n) => $n->value, Nutrient::cases()))
        ->toBe(['protein', 'carbs', 'sugars', 'fat', 'saturated_fat', 'fiber', 'salt']);
});

it('maps each nutrient to its per-100g column', function () {
    expect(Nutrient::columns())->toBe([
        'protein_per_100g', 'carbs_per_100g', 'sugars_per_100g', 'fat_per_100g',
        'saturated_fat_per_100g', 'fiber_per_100g', 'salt_per_100g',
    ])->and(Nutrient::SaturatedFat->column())->toBe('saturated_fat_per_100g');
});

it('has French labels and default goal types', function () {
    expect(Nutrient::Salt->label())->toBe('Sel')
        ->and(Nutrient::Sugars->label())->toBe('Sucres')
        ->and(Nutrient::Salt->defaultGoalType())->toBe('max')
        ->and(Nutrient::Sugars->defaultGoalType())->toBe('max')
        ->and(Nutrient::SaturatedFat->defaultGoalType())->toBe('max')
        ->and(Nutrient::Protein->defaultGoalType())->toBe('min')
        ->and(Nutrient::Fiber->defaultGoalType())->toBe('min')
        ->and(Nutrient::Carbs->defaultGoalType())->toBe('target')
        ->and(Nutrient::Fat->defaultGoalType())->toBe('target');
});
