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
 * @property string|null $brand
 * @property string|null $barcode
 * @property string $source manual|scan|off
 * @property string|null $sugars_per_100g
 * @property string|null $saturated_fat_per_100g
 * @property string|null $fiber_per_100g
 * @property string|null $salt_per_100g
 * @property Carbon|null $last_used_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'name', 'brand', 'barcode', 'source', 'kcal_per_100g', 'protein_per_100g', 'carbs_per_100g', 'fat_per_100g',
    'sugars_per_100g', 'saturated_fat_per_100g', 'fiber_per_100g', 'salt_per_100g', 'last_used_at',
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
            'sugars_per_100g' => 'decimal:2',
            'saturated_fat_per_100g' => 'decimal:2',
            'fiber_per_100g' => 'decimal:2',
            'salt_per_100g' => 'decimal:2',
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
