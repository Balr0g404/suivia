<?php

namespace Database\Factories;

use App\Enums\Nutrient;
use App\Models\NutrientGoal;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<NutrientGoal> */
class NutrientGoalFactory extends Factory
{
    private static int $nutrientOffset = 0;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $nutrients = array_map(fn (Nutrient $nutrient) => $nutrient->value, Nutrient::cases());

        return [
            'user_id' => User::factory(),
            'nutrient' => $nutrients[self::$nutrientOffset++ % count($nutrients)],
            'type' => fake()->randomElement(['max', 'min', 'target']),
            'amount_g' => fake()->randomFloat(2, 1, 300),
        ];
    }
}
