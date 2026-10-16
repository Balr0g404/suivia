<?php

use App\Models\User;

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
