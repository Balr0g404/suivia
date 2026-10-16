<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

const TEMP_PASSWORD = 'Temp-Passw0rd-2026!';

beforeEach(function () {
    $this->admin = User::factory()->admin()->create(['name' => 'Alice Admin']);
});

it('forbids non-administrators on the list and on creation', function () {
    $member = User::factory()->create();

    $this->actingAs($member)->get(route('admin.users.index'))->assertForbidden();
    $this->actingAs($member)->post(route('admin.users.store'), [])->assertForbidden();
});

it('redirects guests to the login page', function () {
    $this->get(route('admin.users.index'))->assertRedirect(route('login'));
});

it('lists users sorted by name with their flags', function () {
    User::factory()->create(['name' => 'Zoé']);
    User::factory()->disabled()->mustChangePassword()->create(['name' => 'Bob']);

    $this->actingAs($this->admin)
        ->get(route('admin.users.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/users/index')
            ->has('passwordRules')
            ->has('users', 3)
            ->where('users.0.name', 'Alice Admin')
            ->where('users.0.is_admin', true)
            ->where('users.0.is_self', true)
            ->where('users.1.name', 'Bob')
            ->where('users.1.must_change_password', true)
            ->where('users.1.is_self', false)
            ->whereNot('users.1.disabled_at', null)
            ->where('users.2.name', 'Zoé'));
});

it('creates a verified member that must change the temporary password', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.users.store'), [
            'name' => 'Camille Dupont',
            'email' => 'camille@example.com',
            'password' => TEMP_PASSWORD,
        ])
        ->assertRedirect(route('admin.users.index'));

    $user = User::query()->where('email', 'camille@example.com')->sole();
    expect($user->name)->toBe('Camille Dupont')
        ->and($user->is_admin)->toBeFalse()
        ->and($user->must_change_password)->toBeTrue()
        ->and($user->email_verified_at)->not->toBeNull()
        ->and($user->disabled_at)->toBeNull()
        ->and(Hash::check(TEMP_PASSWORD, $user->password))->toBeTrue();
});

it('creates an administrator when asked', function () {
    $this->actingAs($this->admin)->post(route('admin.users.store'), [
        'name' => 'Deux Admin', 'email' => 'deux@example.com', 'password' => TEMP_PASSWORD, 'is_admin' => 1,
    ]);

    expect(User::query()->where('email', 'deux@example.com')->sole()->is_admin)->toBeTrue();
});

it('stores the e-mail in lowercase and refuses duplicates whatever the case', function () {
    $this->actingAs($this->admin)->post(route('admin.users.store'), [
        'name' => 'Eve', 'email' => 'Eve@Example.COM', 'password' => TEMP_PASSWORD,
    ]);

    expect(User::query()->where('email', 'eve@example.com')->exists())->toBeTrue();

    $this->post(route('admin.users.store'), [
        'name' => 'Eve bis', 'email' => 'EVE@example.com', 'password' => TEMP_PASSWORD,
    ])->assertSessionHasErrors('email');

    expect(User::query()->where('email', 'like', 'eve%')->count())->toBe(1);
});

it('rejects invalid input', function (array $overrides, string $field) {
    $payload = array_merge(['name' => 'Fred', 'email' => 'fred@example.com', 'password' => TEMP_PASSWORD], $overrides);

    $this->actingAs($this->admin)->post(route('admin.users.store'), $payload)->assertSessionHasErrors($field);

    expect(User::query()->where('email', 'fred@example.com')->exists())->toBeFalse();
})->with([
    'missing name' => [['name' => ''], 'name'],
    'missing e-mail' => [['email' => ''], 'email'],
    'bad e-mail' => [['email' => 'not-an-email'], 'email'],
    'missing password' => [['password' => ''], 'password'],
    'short password' => [['password' => 'abc'], 'password'],
    'is_admin not boolean' => [['is_admin' => 'maybe'], 'is_admin'],
]);

it('refuses an e-mail that already exists', function () {
    User::factory()->create(['email' => 'taken@example.com']);

    $this->actingAs($this->admin)->post(route('admin.users.store'), [
        'name' => 'Gus', 'email' => 'taken@example.com', 'password' => TEMP_PASSWORD,
    ])->assertSessionHasErrors('email');
});
