<?php

namespace App\Models;

use App\Casts\UtcDateTime;
use App\Models\Concerns\OwnedByUser;
use Database\Factories\TreatmentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string|null $dose
 * @property string|null $notes
 * @property string $schedule
 * @property list<int>|null $weekdays
 * @property int|null $interval_days
 * @property Carbon $starts_on
 * @property Carbon|null $ends_on
 * @property bool $paused
 * @property bool $remind
 * @property int $reminder_delay_minutes
 * @property int|null $min_interval_minutes
 * @property Carbon|null $archived_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'name', 'dose', 'notes', 'schedule', 'weekdays', 'interval_days', 'starts_on', 'ends_on',
    'paused', 'remind', 'reminder_delay_minutes', 'min_interval_minutes',
])]
class Treatment extends Model
{
    /** @use HasFactory<TreatmentFactory> */
    use HasFactory, OwnedByUser;

    public const SCHEDULES = ['daily', 'weekdays', 'interval', 'as_needed'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'weekdays' => 'array',
            'interval_days' => 'integer',
            'starts_on' => 'date',
            'ends_on' => 'date',
            'paused' => 'boolean',
            'remind' => 'boolean',
            'reminder_delay_minutes' => 'integer',
            'min_interval_minutes' => 'integer',
            'archived_at' => UtcDateTime::class,
        ];
    }

    /**
     * @return HasMany<TreatmentTime, $this>
     */
    public function times(): HasMany
    {
        return $this->hasMany(TreatmentTime::class)->orderBy('time');
    }

    /**
     * @return HasMany<TreatmentDose, $this>
     */
    public function doses(): HasMany
    {
        return $this->hasMany(TreatmentDose::class);
    }
}
