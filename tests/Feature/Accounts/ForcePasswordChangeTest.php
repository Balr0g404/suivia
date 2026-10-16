<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

const NEW_PASSWORD = 'Correct-Horse-Battery-9!';

beforeEach(function () {
    $this->user = User::factory()->mustChangePassword()->create();
});

it('redirects every protected route to the password change page', function (string $route, array $params) {
    $this->actingAs($this->user)
        ->get(route($route, $params))
        ->assertRedirect(route('password.change.show'));
})->with([
    'dashboard' => ['dashboard', []],
    'journal' => ['journal.show', []],
    'foods' => ['foods.index', []],
    'transit' => ['transit.show', []],
    'profile settings' => ['profile.edit', []],
]);

it('lets a normal user through', function () {
    $this->actingAs(User::factory()->create())->get(route('dashboard'))->assertOk();
});

it('shows the password change page to a flagged user', function () {
    $this->actingAs($this->user)
        ->get(route('password.change.show'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('auth/force-password-change')->has('passwordRules'));
});

it('sends an unflagged user away from the password change page', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('password.change.show'))
        ->assertRedirect(route('dashboard'));
});

it('redirects guests to the login page', function () {
    $this->get(route('password.change.show'))->assertRedirect(route('login'));
});

it('still allows logging out', function () {
    $this->actingAs($this->user)->post(route('logout'))->assertRedirect();

    $this->assertGuest();
});

it('changes the password, clears the flag and unlocks the app', function () {
    $this->actingAs($this->user)
        ->put(route('password.change.update'), ['password' => NEW_PASSWORD, 'password_confirmation' => NEW_PASSWORD])
        ->assertRedirect(route('dashboard'));

    $fresh = $this->user->fresh();
    expect($fresh->must_change_password)->toBeFalse()
        ->and(Hash::check(NEW_PASSWORD, $fresh->password))->toBeTrue();

    $this->get(route('dashboard'))->assertOk();
});

it('refuses the current temporary password as the new one', function () {
    $this->actingAs($this->user)
        ->put(route('password.change.update'), ['password' => 'password', 'password_confirmation' => 'password'])
        ->assertSessionHasErrors('password');

    expect($this->user->fresh()->must_change_password)->toBeTrue();
});

it('refuses a mismatched confirmation', function () {
    $this->actingAs($this->user)
        ->put(route('password.change.update'), ['password' => NEW_PASSWORD, 'password_confirmation' => 'something else'])
        ->assertSessionHasErrors('password');

    expect($this->user->fresh()->must_change_password)->toBeTrue();
});

it('refuses a missing password', function () {
    $this->actingAs($this->user)
        ->put(route('password.change.update'), [])
        ->assertSessionHasErrors('password');
});
