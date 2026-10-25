<?php

namespace Database\Factories;

use App\Models\Treatment;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Treatment> */
class TreatmentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => fake()->word(),
            'dose' => '20 mg',
            'notes' => null,
            'schedule' => 'daily',
            'weekdays' => null,
            'interval_days' => null,
            'starts_on' => '2026-01-01',
            'ends_on' => null,
            'paused' => false,
            'remind' => true,
            'reminder_delay_minutes' => 0,
        ];
    }

    /**
     * @param  list<int>  $days
     */
    public function weekdays(array $days): static
    {
        return $this->state(fn () => ['schedule' => 'weekdays', 'weekdays' => $days]);
    }

    public function paused(): static
    {
        return $this->state(fn () => ['paused' => true]);
    }

    public function asNeeded(?int $minIntervalMinutes = null): static
    {
        return $this->state(fn () => ['schedule' => 'as_needed', 'min_interval_minutes' => $minIntervalMinutes]);
    }
}
