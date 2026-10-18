<?php

namespace App\Models;

use Database\Factories\TreatmentTimeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $treatment_id
 * @property string $time
 * @property string|null $dose
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['time', 'dose'])]
class TreatmentTime extends Model
{
    /** @use HasFactory<TreatmentTimeFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<Treatment, $this>
     */
    public function treatment(): BelongsTo
    {
        return $this->belongsTo(Treatment::class);
    }
}
