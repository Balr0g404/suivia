<?php

namespace App\Models;

use App\Models\Concerns\OwnedByUser;
use Database\Factories\TreatmentSlotFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * A moment of the day (Matin, Midi, Soir, Coucher, or one the person made up) that groups the doses of the day.
 *
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $time Default time of the slot, HH:MM.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'time'])]
class TreatmentSlot extends Model
{
    /** @use HasFactory<TreatmentSlotFactory> */
    use HasFactory, OwnedByUser;

    /**
     * @return HasMany<TreatmentTime, $this>
     */
    public function times(): HasMany
    {
        return $this->hasMany(TreatmentTime::class, 'slot_id');
    }
}
