<?php

namespace App\Models;

use App\Casts\UtcDateTime;
use App\Models\Concerns\OwnedByUser;
use Database\Factories\TransitEventFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $type
 * @property Carbon $occurred_at
 * @property string|null $comment
 * @property int|null $urgency_level
 * @property bool|null $leak
 * @property bool|null $asleep
 * @property int|null $bristol
 * @property bool|null $stool_urgent
 * @property bool|null $straining_or_pain
 * @property bool|null $blood
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'type', 'occurred_at', 'comment', 'urgency_level', 'leak', 'asleep',
    'bristol', 'stool_urgent', 'straining_or_pain', 'blood',
])]
class TransitEvent extends Model
{
    /** @use HasFactory<TransitEventFactory> */
    use HasFactory, OwnedByUser;

    public const TYPE_VOID = 'void';

    public const TYPE_STOOL = 'stool';

    /**
     * @return array<string, mixed>
     */
    protected function casts(): array
    {
        return [
            'occurred_at' => UtcDateTime::class,
            'urgency_level' => 'integer',
            'leak' => 'boolean',
            'asleep' => 'boolean',
            'bristol' => 'integer',
            'stool_urgent' => 'boolean',
            'straining_or_pain' => 'boolean',
            'blood' => 'boolean',
        ];
    }
}
