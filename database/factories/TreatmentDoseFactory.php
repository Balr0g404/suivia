<?php

namespace Database\Factories;

use App\Models\Treatment;
use App\Models\TreatmentDose;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<TreatmentDose> */
class TreatmentDoseFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'treatment_id' => Treatment::factory(),
            'user_id' => fn (array $attributes) => (int) Treatment::withoutGlobalScopes()->whereKey($attributes['treatment_id'])->value('user_id'),
            'treatment_time_id' => null,
            'due_at' => now()->subHour(),
            'status' => TreatmentDose::STATUS_PENDING,
            'taken_at' => null,
            'notified_at' => null,
        ];
    }

    public function taken(): static
    {
        return $this->state(fn () => ['status' => TreatmentDose::STATUS_TAKEN, 'taken_at' => now()]);
    }

    public function skipped(): static
    {
        return $this->state(fn () => ['status' => TreatmentDose::STATUS_SKIPPED]);
    }

    public function dueAt(CarbonInterface $at): static
    {
        return $this->state(fn () => ['due_at' => $at]);
    }
}
