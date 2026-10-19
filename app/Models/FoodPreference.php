<?php

namespace App\Models;

use App\Models\Concerns\OwnedByUser;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * One cell of the dietitian's "goûts et aversions" assessment.
 *
 * @property int $id
 * @property int $user_id
 * @property string $food_group One of App\Enums\FoodGroup.
 * @property string $kind One of App\Enums\PreferenceKind.
 * @property string $content
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['food_group', 'kind', 'content'])]
class FoodPreference extends Model
{
    use OwnedByUser;
}
