<?php

namespace Database\Factories;

use App\Models\CalorieBudget;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<CalorieBudget> */
class CalorieBudgetFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'daily_kcal' => fake()->numberBetween(1400, 2600),
            'effective_from' => fake()->unique()->dateTimeBetween('-2 years', 'now')->format('Y-m-d'),
        ];
    }
}
