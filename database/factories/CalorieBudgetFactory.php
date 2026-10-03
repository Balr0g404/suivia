<?php

namespace Database\Factories;

use App\Models\CalorieBudget;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<CalorieBudget> */
class CalorieBudgetFactory extends Factory
{
    private static int $dayOffset = 0;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'daily_kcal' => fake()->numberBetween(1400, 2600),
            'effective_from' => now()->subDays(self::$dayOffset++)->toDateString(),
        ];
    }
}
