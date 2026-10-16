<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

const ADMIN_PASSWORD = 'Correct-Horse-Battery-9!';

it('creates an administrator from options', function () {
    $this->artisan('app:create-admin', [
        'email' => 'Boss@Example.com', '--name' => 'La Direction', '--password' => ADMIN_PASSWORD,
    ])->assertSuccessful();

    $user = User::query()->where('email', 'boss@example.com')->sole();
    expect($user->name)->toBe('La Direction')
        ->and($user->is_admin)->toBeTrue()
        ->and($user->email_verified_at)->not->toBeNull()
        ->and($user->must_change_password)->toBeFalse()
        ->and($user->isDisabled())->toBeFalse()
        ->and(Hash::check(ADMIN_PASSWORD, $user->password))->toBeTrue();
});

it('asks for the password when it is not given and defaults the name', function () {
    $this->artisan('app:create-admin', ['email' => 'chef@example.com'])
        ->expectsQuestion('Mot de passe', ADMIN_PASSWORD)
        ->assertSuccessful();

    $user = User::query()->where('email', 'chef@example.com')->sole();
    expect($user->name)->toBe('chef')
        ->and(Hash::check(ADMIN_PASSWORD, $user->password))->toBeTrue();
});

it('promotes an existing user without touching the password', function () {
    $user = User::factory()->disabled()->unverified()->create(['email' => 'member@example.com']);
    $oldHash = $user->password;

    $this->artisan('app:create-admin', ['email' => 'member@example.com'])->assertSuccessful();

    $fresh = $user->fresh();
    expect($fresh->is_admin)->toBeTrue()
        ->and($fresh->isDisabled())->toBeFalse()
        ->and($fresh->email_verified_at)->not->toBeNull()
        ->and($fresh->password)->toBe($oldHash);
});

it('fails on an invalid e-mail without writing anything', function () {
    $this->artisan('app:create-admin', ['email' => 'not-an-email', '--password' => ADMIN_PASSWORD])
        ->assertFailed();

    expect(User::query()->count())->toBe(0);
});

it('fails on a weak password without writing anything', function () {
    $this->artisan('app:create-admin', ['email' => 'weak@example.com', '--password' => 'abc'])
        ->assertFailed();

    expect(User::query()->where('email', 'weak@example.com')->exists())->toBeFalse();
});
