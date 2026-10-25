<?php

use App\Models\Treatment;
use App\Models\TreatmentSlot;
use App\Models\TreatmentTime;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

function slotNamed(User $user, string $name): TreatmentSlot
{
    return TreatmentSlot::withoutGlobalScopes()->where('user_id', $user->id)->where('name', $name)->firstOrFail();
}

it('creates a slot', function () {
    $this->post(route('treatments.slots.store'), ['name' => 'Avant le repas', 'time' => '11:45'])->assertRedirect();

    $slot = slotNamed($this->user, 'Avant le repas');

    expect($slot->time)->toBe('11:45');
});

it('refuses a slot name already used, whatever the case', function () {
    $this->post(route('treatments.slots.store'), ['name' => 'matin', 'time' => '09:00'])->assertSessionHasErrors('name');
});

it('refuses a slot name of 41 characters', function () {
    $this->post(route('treatments.slots.store'), ['name' => str_repeat('a', 41), 'time' => '09:00'])->assertSessionHasErrors('name');
});

it('refuses a slot time that does not exist', function () {
    $this->post(route('treatments.slots.store'), ['name' => 'Pause', 'time' => '25:00'])->assertSessionHasErrors('time');
});

it('renames a slot and moves its default time', function () {
    $slot = slotNamed($this->user, 'Matin');

    $this->put(route('treatments.slots.update', $slot), ['name' => 'Lever', 'time' => '07:15'])->assertRedirect();

    expect($slot->fresh()->name)->toBe('Lever')
        ->and($slot->fresh()->time)->toBe('07:15');
});

it('lets a slot keep its own name when it is edited', function () {
    $slot = slotNamed($this->user, 'Matin');

    $this->put(route('treatments.slots.update', $slot), ['name' => 'Matin', 'time' => '07:15'])->assertRedirect()->assertSessionHasNoErrors();

    expect($slot->fresh()->time)->toBe('07:15');
});

it('deletes a slot and keeps the dose times that were in it', function () {
    $slot = slotNamed($this->user, 'Soir');
    $time = TreatmentTime::factory()->for(Treatment::factory()->for($this->user)->create())->create(['slot_id' => $slot->id]);

    $this->delete(route('treatments.slots.destroy', $slot))->assertRedirect();

    expect(TreatmentSlot::withoutGlobalScopes()->whereKey($slot->id)->exists())->toBeFalse()
        ->and($time->fresh()->slot_id)->toBeNull();
});

it('does not let another user touch a slot', function () {
    $slot = slotNamed(User::factory()->create(), 'Matin');

    $this->put(route('treatments.slots.update', $slot), ['name' => 'Pris', 'time' => '09:00'])->assertNotFound();
    $this->delete(route('treatments.slots.destroy', $slot))->assertNotFound();

    expect($slot->fresh()->name)->toBe('Matin');
});

it('is closed when the treatments module is off', function () {
    $this->user->forceFill(['enabled_modules' => ['journal']])->save();

    $this->post(route('treatments.slots.store'), ['name' => 'Pause', 'time' => '16:00'])->assertRedirect(route('dashboard'));
});
