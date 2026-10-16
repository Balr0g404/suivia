<?php

use App\Models\User;
use App\Services\AccountSafeguards;
use Illuminate\Validation\ValidationException;

beforeEach(function () {
    $this->safeguards = new AccountSafeguards;
});

it('refuses to act on oneself', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->admin()->create();

    expect(fn () => $this->safeguards->assertCanChange($admin, $admin))->toThrow(ValidationException::class);
});

it('refuses to touch the last active administrator', function () {
    $sole = User::factory()->admin()->create();
    $actor = User::factory()->admin()->disabled()->create();

    expect(fn () => $this->safeguards->assertCanChange($actor, $sole))->toThrow(ValidationException::class)
        ->and(fn () => $this->safeguards->assertNotLastActiveAdmin($sole))->toThrow(ValidationException::class);
});

it('allows acting on another administrator when one remains', function () {
    $actor = User::factory()->admin()->create();
    $other = User::factory()->admin()->create();

    $this->safeguards->assertCanChange($actor, $other);
    $this->safeguards->assertNotLastActiveAdmin($other);

    expect(true)->toBeTrue();
});

it('allows acting on a regular member', function () {
    $actor = User::factory()->admin()->create();

    $this->safeguards->assertCanChange($actor, User::factory()->create());

    expect(true)->toBeTrue();
});

it('reports the error under the requested field', function () {
    $sole = User::factory()->admin()->create();

    try {
        $this->safeguards->assertNotLastActiveAdmin($sole, 'password');
    } catch (ValidationException $e) {
        expect($e->errors())->toHaveKey('password');

        return;
    }

    $this->fail('Expected a ValidationException.');
});
