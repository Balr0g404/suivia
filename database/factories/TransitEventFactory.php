<?php

namespace Database\Factories;

use App\Models\TransitEvent;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<TransitEvent> */
class TransitEventFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'occurred_at' => now()->subHours(fake()->numberBetween(1, 72)),
            'comment' => null,
            ...self::voidFields(),
        ];
    }

    public function void(): static
    {
        return $this->state(fn () => self::voidFields());
    }

    public function stool(): static
    {
        return $this->state(fn () => self::stoolFields());
    }

    public function asleep(): static
    {
        return $this->state(fn () => ['asleep' => true]);
    }

    /**
     * @return array<string, mixed>
     */
    private static function voidFields(): array
    {
        return [
            'type' => TransitEvent::TYPE_VOID,
            'urgency_level' => 0,
            'leak' => false,
            'asleep' => false,
            'bristol' => null,
            'stool_urgent' => null,
            'straining_or_pain' => null,
            'blood' => null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private static function stoolFields(): array
    {
        return [
            'type' => TransitEvent::TYPE_STOOL,
            'urgency_level' => null,
            'leak' => null,
            'asleep' => null,
            'bristol' => 4,
            'stool_urgent' => false,
            'straining_or_pain' => false,
            'blood' => false,
        ];
    }
}
