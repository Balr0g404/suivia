<?php

use App\Models\TransitEvent;
use App\Models\User;
use App\Services\TransitNightDefault;
use Illuminate\Support\Carbon;

it('updates the night window', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->put(route('transit.settings.night'), ['night_starts_at' => '22:30', 'night_ends_at' => '06:15'])
        ->assertSessionHasNoErrors()->assertRedirect();

    $fresh = $user->fresh();
    expect(substr((string) $fresh->night_starts_at, 0, 5))->toBe('22:30')
        ->and(substr((string) $fresh->night_ends_at, 0, 5))->toBe('06:15');
});

it('keeps a window that crosses midnight and one that does not', function (string $start, string $end) {
    $user = User::factory()->create();

    $this->actingAs($user)->put(route('transit.settings.night'), ['night_starts_at' => $start, 'night_ends_at' => $end])
        ->assertSessionHasNoErrors();

    expect(substr((string) $user->fresh()->night_starts_at, 0, 5))->toBe($start);
})->with([
    'crossing midnight' => ['23:00', '07:00'],
    'same day' => ['01:00', '05:00'],
]);

it('refuses identical or invalid times', function (array $payload, string $field) {
    $user = User::factory()->create();

    $this->actingAs($user)->put(route('transit.settings.night'), $payload)->assertSessionHasErrors($field);

    expect(substr((string) $user->fresh()->night_starts_at, 0, 5))->toBe('23:00');
})->with([
    'identical' => [['night_starts_at' => '23:00', 'night_ends_at' => '23:00'], 'night_ends_at'],
    'missing start' => [['night_starts_at' => '', 'night_ends_at' => '07:00'], 'night_starts_at'],
    'missing end' => [['night_starts_at' => '23:00', 'night_ends_at' => ''], 'night_ends_at'],
    'bad format' => [['night_starts_at' => '25:00', 'night_ends_at' => '07:00'], 'night_starts_at'],
    'seconds not accepted' => [['night_starts_at' => '23:00:00', 'night_ends_at' => '07:00'], 'night_starts_at'],
    'text' => [['night_starts_at' => 'tard', 'night_ends_at' => '07:00'], 'night_starts_at'],
]);

it('does not rewrite the history of asleep flags', function () {
    $user = User::factory()->create();
    $event = TransitEvent::factory()->for($user)->create(['occurred_at' => Carbon::parse('2026-03-05 02:00', 'Europe/Paris'), 'asleep' => true]);

    $this->actingAs($user)->put(route('transit.settings.night'), ['night_starts_at' => '04:00', 'night_ends_at' => '06:00'])
        ->assertSessionHasNoErrors();

    expect($event->fresh()->asleep)->toBeTrue()
        ->and((new TransitNightDefault)->isAsleepByDefault($user->fresh(), Carbon::parse('2026-03-05 02:00', 'Europe/Paris')))->toBeFalse();
});

it('does not touch other users', function () {
    $other = User::factory()->create();

    $this->actingAs(User::factory()->create())->put(route('transit.settings.night'), ['night_starts_at' => '21:00', 'night_ends_at' => '05:00']);

    expect(substr((string) $other->fresh()->night_starts_at, 0, 5))->toBe('23:00');
});

it('is exposed on the journal page after the change', function () {
    $user = User::factory()->create();
    $this->actingAs($user)->put(route('transit.settings.night'), ['night_starts_at' => '22:00', 'night_ends_at' => '06:30']);

    $this->get(route('transit.show'))->assertInertia(fn ($page) => $page->where('night.starts_at', '22:00')->where('night.ends_at', '06:30'));
});

it('requires authentication and verification', function () {
    $this->put(route('transit.settings.night'), [])->assertRedirect(route('login'));
    $this->actingAs(User::factory()->unverified()->create())->put(route('transit.settings.night'), [])
        ->assertRedirect(route('verification.notice'));
});
