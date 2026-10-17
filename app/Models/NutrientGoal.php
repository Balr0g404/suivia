<?php

namespace App\Models;

use App\Models\Concerns\OwnedByUser;
use Database\Factories\NutrientGoalFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $nutrient One of App\Enums\Nutrient.
 * @property string $type max|min|target
 * @property string $amount_g
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['nutrient', 'type', 'amount_g'])]
class NutrientGoal extends Model
{
    /** @use HasFactory<NutrientGoalFactory> */
    use HasFactory, OwnedByUser;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['amount_g' => 'decimal:2'];
    }
}
