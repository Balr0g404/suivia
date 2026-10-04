<?php

namespace App\Models;

use App\Models\Concerns\OwnedByUser;
use Database\Factories\TransitInterventionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $kind
 * @property Carbon $starts_on
 * @property Carbon|null $ends_on
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'kind', 'starts_on', 'ends_on', 'notes'])]
class TransitIntervention extends Model
{
    /** @use HasFactory<TransitInterventionFactory> */
    use HasFactory, OwnedByUser;

    public const KINDS = ['probiotic', 'medication', 'neurostimulation', 'other'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'starts_on' => 'date',
            'ends_on' => 'date',
        ];
    }
}
