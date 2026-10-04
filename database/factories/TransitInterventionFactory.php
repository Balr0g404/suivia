<?php

namespace Database\Factories;

use App\Models\TransitIntervention;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<TransitIntervention> */
class TransitInterventionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => fake()->words(2, true),
            'kind' => 'probiotic',
            'starts_on' => '2026-01-01',
            'ends_on' => null,
            'notes' => null,
        ];
    }
}
