<?php

namespace Database\Factories;

use App\Models\TreatmentSlot;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<TreatmentSlot> */
class TreatmentSlotFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => fake()->unique()->word(),
            'time' => '16:00',
        ];
    }
}
