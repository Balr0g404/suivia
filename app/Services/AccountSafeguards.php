<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Validation\ValidationException;

class AccountSafeguards
{
    public function assertCanChange(User $actor, User $target): void
    {
        if ($actor->is($target)) {
            throw ValidationException::withMessages([
                'user' => __('Vous ne pouvez pas faire cela sur votre propre compte.'),
            ]);
        }

        $this->assertNotLastActiveAdmin($target);
    }

    public function assertNotLastActiveAdmin(User $target, string $field = 'user'): void
    {
        if ($target->isLastActiveAdmin()) {
            throw ValidationException::withMessages([
                $field => __('Impossible : c’est le dernier administrateur actif.'),
            ]);
        }
    }
}
