<?php

namespace App\Models;

use App\Enums\Emotion;
use App\Enums\Meal;
use App\Models\Concerns\OwnedByUser;
use Database\Factories\FoodEntryFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property Carbon $date
 * @property string|null $eaten_at
 * @property string|null $label Archived free-text label (import/history), no longer displayed.
 * @property Meal $meal
 * @property Emotion|null $emotion
 * @property string|null $emotion_comment
 * @property string $name
 * @property string $quantity_g
 * @property string $kcal_per_100g
 * @property string|null $protein_per_100g
 * @property string|null $carbs_per_100g
 * @property string|null $fat_per_100g
 * @property string|null $sugars_per_100g
 * @property string|null $saturated_fat_per_100g
 * @property string|null $fiber_per_100g
 * @property string|null $salt_per_100g
 * @property int|null $food_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'date', 'eaten_at', 'meal', 'name', 'quantity_g', 'kcal_per_100g',
    'protein_per_100g', 'carbs_per_100g', 'fat_per_100g', 'sugars_per_100g', 'saturated_fat_per_100g',
    'fiber_per_100g', 'salt_per_100g', 'food_id', 'emotion', 'emotion_comment',
])]
class FoodEntry extends Model
{
    /** @use HasFactory<FoodEntryFactory> */
    use HasFactory, OwnedByUser;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date' => 'date',
            'meal' => Meal::class,
            'emotion' => Emotion::class,
            'quantity_g' => 'decimal:2',
            'kcal_per_100g' => 'decimal:2',
            'protein_per_100g' => 'decimal:2',
            'carbs_per_100g' => 'decimal:2',
            'fat_per_100g' => 'decimal:2',
            'sugars_per_100g' => 'decimal:2',
            'saturated_fat_per_100g' => 'decimal:2',
            'fiber_per_100g' => 'decimal:2',
            'salt_per_100g' => 'decimal:2',
        ];
    }

    /**
     * @return BelongsTo<Food, $this>
     */
    public function food(): BelongsTo
    {
        return $this->belongsTo(Food::class);
    }
}
