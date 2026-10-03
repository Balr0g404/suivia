<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\WeightGoal;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<WeightGoal> */
class WeightGoalFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'target_weight_kg' => 70.0,
            'start_weight_kg' => 85.0,
            'start_date' => '2026-01-01',
            'target_date' => null,
            'achieved_at' => null,
            'is_active' => true,
        ];
    }
}
