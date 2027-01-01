<?php

use App\Models\TransitEvent;
use App\Models\TransitExcludedDay;
use App\Models\User;
use Illuminate\Support\Carbon;

beforeEach(function () {
    Carbon::setTestNow(Carbon::create(2026, 3, 10, 9, 0, 0, 'Europe/Paris'));
    $this->user = User::factory()->create();
});

afterEach(fn () => Carbon::setTestNow());

it('excludes a day and keeps its events', function () {
    TransitEvent::factory()->for($this->user)->create(['occurred_at' => '2026-03-05 14:30:00']);

    $this->actingAs($this->user)
        ->put(route('transit.excluded-days.store', '2026-03-05'))
        ->assertRedirect(route('transit.show', '2026-03-05'));

    expect($this->user->transitExcludedDays()->sole()->date->toDateString())->toBe('2026-03-05')
        ->and($this->user->transitEvents()->count())->toBe(1);

    $this->get(route('transit.show', '2026-03-05'))
        ->assertInertia(fn ($page) => $page->where('excluded', true)->has('events', 1));
    $this->get(route('transit.show', '2026-03-06'))
        ->assertInertia(fn ($page) => $page->where('excluded', false));
});

it('keeps a single row when a day is excluded twice', function () {
    $this->actingAs($this->user)->put(route('transit.excluded-days.store', '2026-03-05'));

    $this->put(route('transit.excluded-days.store', '2026-03-05'))
        ->assertRedirect(route('transit.show', '2026-03-05'));

    expect($this->user->transitExcludedDays()->count())->toBe(1);
});

it('restores a day, even when it is already restored', function () {
    TransitExcludedDay::factory()->for($this->user)->create(['date' => '2026-03-05']);

    $this->actingAs($this->user)
        ->delete(route('transit.excluded-days.destroy', '2026-03-05'))
        ->assertRedirect(route('transit.show', '2026-03-05'));

    expect($this->user->transitExcludedDays()->count())->toBe(0);

    $this->get(route('transit.show', '2026-03-05'))
        ->assertInertia(fn ($page) => $page->where('excluded', false));
    $this->delete(route('transit.excluded-days.destroy', '2026-03-05'))
        ->assertRedirect(route('transit.show', '2026-03-05'));
});

it('accepts today and refuses a future day', function () {
    $this->actingAs($this->user)
        ->put(route('transit.excluded-days.store', '2026-03-10'))
        ->assertRedirect(route('transit.show', '2026-03-10'));
    $this->put(route('transit.excluded-days.store', '2026-03-11'))->assertUnprocessable();

    expect($this->user->transitExcludedDays()->count())->toBe(1);
});

it('returns 404 for an impossible date', function () {
    $this->actingAs($this->user)->put('/transit/excluded-days/2026-02-30')->assertNotFound();
    $this->delete('/transit/excluded-days/2026-02-30')->assertNotFound();
});

it('never touches or shows another users excluded day', function () {
    $owner = User::factory()->create();
    TransitExcludedDay::factory()->for($owner)->create(['date' => '2026-03-05']);

    $this->actingAs($this->user)
        ->get(route('transit.show', '2026-03-05'))
        ->assertInertia(fn ($page) => $page->where('excluded', false));
    $this->delete(route('transit.excluded-days.destroy', '2026-03-05'));

    expect($owner->transitExcludedDays()->withoutGlobalScopes()->count())->toBe(1);
});

it('redirects guests to the login page', function () {
    $this->put(route('transit.excluded-days.store', '2026-03-05'))->assertRedirect(route('login'));
});
