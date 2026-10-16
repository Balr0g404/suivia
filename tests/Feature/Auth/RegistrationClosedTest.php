<?php

use App\Models\User;
use Laravel\Fortify\Features;

it('has the registration feature turned off', function () {
    expect(Features::enabled(Features::registration()))->toBeFalse();
});

it('has no registration page', function () {
    $this->get('/register')->assertNotFound();
});

it('has no registration endpoint', function () {
    $this->post('/register', [
        'name' => 'Intruder',
        'email' => 'intruder@example.com',
        'password' => 'Correct-Horse-Battery-9!',
        'password_confirmation' => 'Correct-Horse-Battery-9!',
    ])->assertNotFound();

    expect(User::query()->where('email', 'intruder@example.com')->exists())->toBeFalse();
});
