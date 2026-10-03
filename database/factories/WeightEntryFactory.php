<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\WeightEntry;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<WeightEntry> */
class WeightEntryFactory extends Factory
{
    private static int $dayOffset = 0;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'date' => now()->subDays(self::$dayOffset++)->toDateString(),
            'weight_kg' => fake()->randomFloat(1, 50, 120),
        ];
    }
}
