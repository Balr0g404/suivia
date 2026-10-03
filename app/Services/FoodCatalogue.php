<?php

namespace App\Services;

use App\Models\Food;
use App\Models\User;

class FoodCatalogue
{
    /**
     * @param  array<string, mixed>  $data  Validated entry data.
     */
    public function rememberFromEntry(User $user, array $data): Food
    {
        return $user->foods()->updateOrCreate(
            ['name' => $data['name']],
            [
                'kcal_per_100g' => $data['kcal_per_100g'],
                'protein_per_100g' => $data['protein_per_100g'] ?? null,
                'carbs_per_100g' => $data['carbs_per_100g'] ?? null,
                'fat_per_100g' => $data['fat_per_100g'] ?? null,
                'last_used_at' => now(),
            ],
        );
    }

    public function recordUse(User $user, ?int $foodId): void
    {
        if ($foodId === null) {
            return;
        }

        $user->foods()->whereKey($foodId)->update(['last_used_at' => now()]);
    }
}
