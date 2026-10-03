<?php

namespace App\Models;

use App\Models\Concerns\OwnedByUser;
use Database\Factories\CalorieBudgetFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int $daily_kcal
 * @property Carbon $effective_from
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['daily_kcal', 'effective_from'])]
class CalorieBudget extends Model
{
    /** @use HasFactory<CalorieBudgetFactory> */
    use HasFactory, OwnedByUser;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'daily_kcal' => 'integer',
            'effective_from' => 'date',
        ];
    }
}
