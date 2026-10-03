<?php

namespace App\Models;

use App\Models\Concerns\OwnedByUser;
use Database\Factories\WeightGoalFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $target_weight_kg
 * @property string $start_weight_kg
 * @property Carbon $start_date
 * @property Carbon|null $target_date
 * @property Carbon|null $achieved_at
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'target_weight_kg', 'start_weight_kg', 'start_date', 'target_date',
    'achieved_at', 'is_active',
])]
class WeightGoal extends Model
{
    /** @use HasFactory<WeightGoalFactory> */
    use HasFactory, OwnedByUser;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'target_weight_kg' => 'decimal:1',
            'start_weight_kg' => 'decimal:1',
            'start_date' => 'date',
            'target_date' => 'date',
            'achieved_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }
}
