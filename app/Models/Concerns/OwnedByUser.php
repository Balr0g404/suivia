<?php

namespace App\Models\Concerns;

use App\Models\Scopes\OwnedByUserScope;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Auth;

trait OwnedByUser
{
    public static function bootOwnedByUser(): void
    {
        static::addGlobalScope(new OwnedByUserScope);

        static::creating(function (Model $model) {
            if ($model->getAttribute('user_id') === null && Auth::hasUser()) {
                $model->setAttribute('user_id', Auth::id());
            }
        });
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
