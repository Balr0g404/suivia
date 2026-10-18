<?php

namespace App\Models;

use App\Casts\UtcDateTime;
use App\Models\Concerns\OwnedByUser;
use Database\Factories\TreatmentDoseFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int $treatment_id
 * @property int|null $treatment_time_id
 * @property Carbon|null $due_at
 * @property string $status
 * @property Carbon|null $taken_at
 * @property Carbon|null $notified_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['treatment_id', 'treatment_time_id', 'due_at', 'status', 'taken_at', 'notified_at'])]
class TreatmentDose extends Model
{
    /** @use HasFactory<TreatmentDoseFactory> */
    use HasFactory, OwnedByUser;

    public const STATUS_PENDING = 'pending';

    public const STATUS_TAKEN = 'taken';

    public const STATUS_SKIPPED = 'skipped';

    public const STATUSES = [self::STATUS_PENDING, self::STATUS_TAKEN, self::STATUS_SKIPPED];

    /**
     * @return array<string, mixed>
     */
    protected function casts(): array
    {
        return [
            'due_at' => UtcDateTime::class,
            'taken_at' => UtcDateTime::class,
            'notified_at' => UtcDateTime::class,
        ];
    }

    /**
     * @return BelongsTo<Treatment, $this>
     */
    public function treatment(): BelongsTo
    {
        return $this->belongsTo(Treatment::class);
    }

    /**
     * @return BelongsTo<TreatmentTime, $this>
     */
    public function treatmentTime(): BelongsTo
    {
        return $this->belongsTo(TreatmentTime::class);
    }
}
