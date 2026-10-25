<?php

namespace Database\Factories;

use App\Models\Treatment;
use App\Models\TreatmentTime;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<TreatmentTime> */
class TreatmentTimeFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'treatment_id' => Treatment::factory(),
            'time' => '08:00',
            'dose' => null,
            'slot_id' => null,
        ];
    }
}
