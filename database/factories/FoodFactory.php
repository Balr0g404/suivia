<?php

namespace Database\Factories;

use App\Models\Food;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Food> */
class FoodFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => fake()->unique()->words(2, true),
            'kcal_per_100g' => fake()->randomFloat(2, 20, 600),
            'protein_per_100g' => null,
            'carbs_per_100g' => null,
            'fat_per_100g' => null,
            'brand' => null,
            'barcode' => null,
            'source' => 'manual',
            'last_used_at' => null,
        ];
    }

    public function withMacros(): static
    {
        return $this->state(fn () => [
            'protein_per_100g' => fake()->randomFloat(2, 0, 30),
            'carbs_per_100g' => fake()->randomFloat(2, 0, 80),
            'fat_per_100g' => fake()->randomFloat(2, 0, 40),
            'sugars_per_100g' => fake()->randomFloat(2, 0, 20),
            'saturated_fat_per_100g' => fake()->randomFloat(2, 0, 10),
            'fiber_per_100g' => fake()->randomFloat(2, 0, 10),
            'salt_per_100g' => fake()->randomFloat(2, 0, 3),
        ]);
    }
}
