<?php

use App\Models\User;

it('lets a visitor register and sends them to email verification', function () {
    $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password-1234',
        'password_confirmation' => 'password-1234',
    ])->assertRedirect();

    $this->assertAuthenticated();
    $this->get(route('dashboard'))->assertRedirect(route('verification.notice'));
});

it('lets a verified user reach the dashboard', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertOk();
});

it('redirects guests away from protected pages', function () {
    $this->get(route('dashboard'))->assertRedirect(route('login'));
});

it('logs in an existing user', function () {
    $user = User::factory()->create(['password' => 'password-1234']);

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password-1234',
    ])->assertRedirect();

    $this->assertAuthenticatedAs($user);
});
