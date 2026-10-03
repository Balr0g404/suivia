<?php

namespace App\Models;

use App\Models\Concerns\OwnedByUser;
use Database\Factories\FoodFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $kcal_per_100g
 * @property string|null $protein_per_100g
 * @property string|null $carbs_per_100g
 * @property string|null $fat_per_100g
 * @property string|null $off_barcode
 * @property Carbon|null $last_used_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'name', 'kcal_per_100g', 'protein_per_100g', 'carbs_per_100g', 'fat_per_100g',
    'off_barcode', 'last_used_at',
])]
class Food extends Model
{
    /** @use HasFactory<FoodFactory> */
    use HasFactory, OwnedByUser;

    protected $table = 'foods';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'kcal_per_100g' => 'decimal:2',
            'protein_per_100g' => 'decimal:2',
            'carbs_per_100g' => 'decimal:2',
            'fat_per_100g' => 'decimal:2',
            'last_used_at' => 'datetime',
        ];
    }

    /**
     * @return HasMany<FoodEntry, $this>
     */
    public function entries(): HasMany
    {
        return $this->hasMany(FoodEntry::class);
    }
}
