<?php

namespace App\Models;

use App\Models\Concerns\OwnedByUser;
use Database\Factories\TransitExcludedDayFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * A day the user logged badly and keeps out of the transit statistics.
 *
 * @property int $id
 * @property int $user_id
 * @property Carbon $date
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['date'])]
class TransitExcludedDay extends Model
{
    /** @use HasFactory<TransitExcludedDayFactory> */
    use HasFactory, OwnedByUser;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['date' => 'date'];
    }
}
