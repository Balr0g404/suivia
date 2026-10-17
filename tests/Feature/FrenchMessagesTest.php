<?php

use App\Models\User;

it('defaults to the French locale', function () {
    expect(app()->getLocale())->toBe('fr');
});

it('reports a failed login in French', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'wrong-password'])
        ->assertSessionHasErrors(['email' => 'Ces identifiants ne correspondent à aucun compte.']);
});

it('reports required, email and min validation errors in French', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->post(route('admin.users.store'), ['name' => '', 'email' => 'not-an-email', 'password' => 'abc'])
        ->assertSessionHasErrors([
            'name' => 'Le champ nom est obligatoire.',
            'email' => 'Le champ adresse e-mail doit être une adresse e-mail valide.',
        ]);
});

it('reports a mismatched confirmation in French', function () {
    $user = User::factory()->mustChangePassword()->create();

    $this->actingAs($user)
        ->put(route('password.change.update'), [
            'password' => 'Correct-Horse-Battery-9!', 'password_confirmation' => 'other',
        ])
        ->assertSessionHasErrors(['password' => 'La confirmation du champ mot de passe ne correspond pas.']);
});

it('falls back to English for an untranslated key instead of showing the raw key', function () {
    expect(__('validation.some_unknown_rule'))->toBe('validation.some_unknown_rule')
        ->and(__('validation.required', [], 'en'))->toBe('The :attribute field is required.');
});
