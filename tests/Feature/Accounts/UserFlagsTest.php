<?php

use App\Models\User;

it('defaults the account flags in memory and in the database', function () {
    $fresh = User::factory()->create();

    expect($fresh)->is_admin->toBeFalse()
        ->must_change_password->toBeFalse()
        ->disabled_at->toBeNull()
        ->and($fresh->fresh())->is_admin->toBeFalse()
        ->must_change_password->toBeFalse()
        ->disabled_at->toBeNull();
});

it('cannot mass-assign the account flags', function () {
    $user = new User;
    $user->fill(['is_admin' => true, 'must_change_password' => true, 'disabled_at' => now()]);

    expect($user->is_admin)->toBeFalse()
        ->and($user->must_change_password)->toBeFalse()
        ->and($user->disabled_at)->toBeNull();
});

it('knows when it is disabled', function () {
    expect(User::factory()->create()->isDisabled())->toBeFalse()
        ->and(User::factory()->disabled()->create()->isDisabled())->toBeTrue();
});

it('counts only active administrators', function () {
    User::factory()->admin()->create();
    User::factory()->admin()->disabled()->create();
    User::factory()->create();

    expect(User::activeAdminCount())->toBe(1);
});

it('recognises the last active administrator', function () {
    $sole = User::factory()->admin()->create();
    $disabledAdmin = User::factory()->admin()->disabled()->create();
    $member = User::factory()->create();

    expect($sole->isLastActiveAdmin())->toBeTrue()
        ->and($disabledAdmin->isLastActiveAdmin())->toBeFalse()
        ->and($member->isLastActiveAdmin())->toBeFalse();
});

it('is not the last administrator when another active one exists', function () {
    $first = User::factory()->admin()->create();
    User::factory()->admin()->create();

    expect($first->isLastActiveAdmin())->toBeFalse();
});
