<?php

namespace Database\Factories;

use App\Enums\Meal;
use App\Models\FoodEntry;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<FoodEntry> */
class FoodEntryFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'date' => fake()->dateTimeBetween('-30 days', 'now')->format('Y-m-d'),
            'eaten_at' => null,
            'label' => null,
            'meal' => Meal::Autre,
            'name' => fake()->words(2, true),
            'quantity_g' => fake()->randomFloat(2, 10, 500),
            'kcal_per_100g' => fake()->randomFloat(2, 20, 600),
            'protein_per_100g' => null,
            'carbs_per_100g' => null,
            'fat_per_100g' => null,
            'food_id' => null,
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
