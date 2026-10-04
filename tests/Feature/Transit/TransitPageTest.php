<?php

use App\Models\TransitEvent;
use App\Models\User;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->user = User::factory()->create();
});

afterEach(fn () => Carbon::setTestNow());

it('redirects guests to the login page', function () {
    $this->get(route('transit.show', '2026-03-05'))->assertRedirect(route('login'));
});

it('renders the requested day with navigation and settings props', function () {
    Carbon::setTestNow(Carbon::create(2026, 3, 10, 9, 41, 0, 'Europe/Paris'));
    TransitEvent::factory()->for($this->user)->create(['occurred_at' => '2026-03-05 14:30:00']);
    TransitEvent::factory()->for($this->user)->stool()->create(['occurred_at' => '2026-03-05 08:15:00']);

    $this->actingAs($this->user)
        ->get(route('transit.show', '2026-03-05'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('transit/index')
            ->where('date', '2026-03-05')
            ->where('prevDate', '2026-03-04')
            ->where('nextDate', '2026-03-06')
            ->where('today', '2026-03-10')
            ->where('now', '2026-03-10T09:41')
            ->where('night.starts_at', '23:00')
            ->where('night.ends_at', '07:00')
            ->where('summary.voids', 1)
            ->where('summary.stools', 1)
            ->has('events', 2)
            ->where('events.0.type', 'stool'));
});

it('exposes the users own night window', function () {
    $this->user->forceFill(['night_starts_at' => '22:30:00', 'night_ends_at' => '06:15:00'])->save();

    $this->actingAs($this->user)
        ->get(route('transit.show', '2026-03-05'))
        ->assertInertia(fn ($page) => $page->where('night.starts_at', '22:30')->where('night.ends_at', '06:15'));
});

it('defaults to today in Paris time', function () {
    // 00:30 on 2 March in Paris is still 1 March in UTC.
    Carbon::setTestNow(Carbon::create(2026, 3, 2, 0, 30, 0, 'Europe/Paris'));

    $this->actingAs($this->user)
        ->get(route('transit.show'))
        ->assertInertia(fn ($page) => $page->where('date', '2026-03-02')->where('today', '2026-03-02'));
});

it('renders an empty day for a user without events', function () {
    $this->actingAs($this->user)
        ->get(route('transit.show', '2030-01-01'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('events', 0)->where('summary.voids', 0)->where('summary.stools', 0));
});

it('returns 404 for impossible or malformed dates', function (string $date) {
    $this->actingAs($this->user)->get('/transit/'.$date)->assertNotFound();
})->with(['2026-02-30', '2026-13-01', 'abc', '2026-3-1']);

it('never shows another users events', function () {
    TransitEvent::factory()->for(User::factory())->create(['occurred_at' => '2026-03-05 10:00:00', 'comment' => 'Secret']);

    $this->actingAs($this->user)
        ->get(route('transit.show', '2026-03-05'))
        ->assertInertia(fn ($page) => $page->has('events', 0));
});
