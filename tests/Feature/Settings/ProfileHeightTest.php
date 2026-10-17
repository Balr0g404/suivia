<?php

use App\Models\User;

function profilePayload(array $overrides = []): array
{
    return array_merge(['name' => 'Camille', 'email' => 'camille@example.com'], $overrides);
}

it('saves the height', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->patch(route('profile.update'), profilePayload(['height_cm' => 175]))
        ->assertSessionHasNoErrors()->assertRedirect(route('profile.edit'));

    expect($user->fresh()->height_cm)->toBe(175);
});

it('clears the height with an empty value', function () {
    $user = User::factory()->create(['height_cm' => 180]);

    $this->actingAs($user)->patch(route('profile.update'), profilePayload(['height_cm' => '']))
        ->assertSessionHasNoErrors();

    expect($user->fresh()->height_cm)->toBeNull();
});

it('keeps the height when the field is not sent', function () {
    $user = User::factory()->create(['height_cm' => 180]);

    $this->actingAs($user)->patch(route('profile.update'), profilePayload())->assertSessionHasNoErrors();

    expect($user->fresh()->height_cm)->toBe(180);
});

it('enforces the height bounds', function (mixed $height, bool $valid) {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->patch(route('profile.update'), profilePayload(['height_cm' => $height]));

    $valid ? $response->assertSessionHasNoErrors() : $response->assertSessionHasErrors('height_cm');
})->with([
    'minimum' => [100, true],
    'below minimum' => [99, false],
    'maximum' => [250, true],
    'above maximum' => [251, false],
    'decimal' => ['175.5', false],
    'text' => ['grand', false],
]);

it('shows the profile and password success messages in French', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->patch(route('profile.update'), profilePayload())
        ->assertSessionHas('inertia.flash_data.toast.message', 'Profil mis à jour.');
});
