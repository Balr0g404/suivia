<?php

use App\Models\User;

it('still lets an active user log in', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect();

    $this->assertAuthenticatedAs($user);
});

it('logs in regardless of the case typed for the e-mail', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), ['email' => strtoupper($user->email), 'password' => 'password'])
        ->assertRedirect();

    $this->assertAuthenticatedAs($user);
});

it('refuses a disabled user even with the right password', function () {
    $user = User::factory()->disabled()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertSessionHasErrors('email');

    $this->assertGuest();
});

it('refuses a wrong password', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'not-the-password'])
        ->assertSessionHasErrors('email');

    $this->assertGuest();
});

it('cuts an open session as soon as the account is disabled', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->get(route('dashboard'))->assertOk();

    $user->forceFill(['disabled_at' => now()])->save();

    $this->get(route('dashboard'))->assertRedirect(route('login'));
    $this->assertGuest();
});

it('lets a re-enabled user back in', function () {
    $user = User::factory()->disabled()->create();
    $user->forceFill(['disabled_at' => null])->save();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect();

    $this->assertAuthenticatedAs($user);
});
