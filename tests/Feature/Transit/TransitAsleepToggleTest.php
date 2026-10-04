<?php

use App\Models\TransitEvent;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('flips asleep on a void in both directions', function () {
    $event = TransitEvent::factory()->for($this->user)->create(['asleep' => false]);

    $this->from(route('transit.show', '2026-03-05'))
        ->patch(route('transit.events.asleep', $event))
        ->assertRedirect(route('transit.show', '2026-03-05'));
    expect($event->fresh()->asleep)->toBeTrue();

    $this->patch(route('transit.events.asleep', $event));
    expect($event->fresh()->asleep)->toBeFalse();
});

it('leaves every other field untouched', function () {
    $event = TransitEvent::factory()->for($this->user)->create([
        'urgency_level' => 3, 'leak' => true, 'comment' => 'garde-moi', 'asleep' => false,
    ]);

    $this->patch(route('transit.events.asleep', $event));

    expect($event->fresh())->urgency_level->toBe(3)->leak->toBeTrue()->comment->toBe('garde-moi');
});

it('refuses to toggle a stool with a 422', function () {
    $event = TransitEvent::factory()->for($this->user)->stool()->create();

    $this->patch(route('transit.events.asleep', $event))->assertStatus(422);

    expect($event->fresh()->asleep)->toBeNull();
});

it('hides other users events', function () {
    $bobEvent = TransitEvent::factory()->for(User::factory())->create(['asleep' => false]);

    $this->patch(route('transit.events.asleep', $bobEvent))->assertNotFound();

    expect($bobEvent->fresh()->asleep)->toBeFalse();
});
