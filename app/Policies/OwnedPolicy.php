<?php

namespace App\Policies;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;

abstract class OwnedPolicy
{
    public function create(User $user): bool
    {
        return true;
    }

    public function view(User $user, Model $model): bool
    {
        return $model->getAttribute('user_id') === $user->id;
    }

    public function update(User $user, Model $model): bool
    {
        return $model->getAttribute('user_id') === $user->id;
    }

    public function delete(User $user, Model $model): bool
    {
        return $model->getAttribute('user_id') === $user->id;
    }
}
