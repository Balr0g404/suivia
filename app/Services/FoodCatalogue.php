<?php

namespace App\Services;

use App\Enums\Nutrient;
use App\Models\Food;
use App\Models\User;

class FoodCatalogue
{
    /**
     * Values an entry copies from its food: name, kcal and every nutrient per 100 g.
     *
     * @return array<string, mixed>
     */
    public function snapshot(Food $food): array
    {
        $values = ['name' => $food->name, 'kcal_per_100g' => $food->kcal_per_100g];

        foreach (Nutrient::columns() as $column) {
            $values[$column] = $food->{$column};
        }

        return $values;
    }

    public function recordUse(User $user, ?int $foodId): void
    {
        if ($foodId === null) {
            return;
        }

        $user->foods()->whereKey($foodId)->update(['last_used_at' => now()]);
    }
}
