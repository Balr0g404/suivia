<?php

use App\Models\TransitEvent;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

function storedInstant(): string
{
    return Carbon::parse(DB::table('transit_events')->orderByDesc('id')->value('occurred_at'))->utc()->toDateTimeString();
}

it('stores a Paris wall-clock string at the right UTC instant', function () {
    $user = User::factory()->create();

    TransitEvent::factory()->for($user)->create(['occurred_at' => '2026-03-05 14:30:00']);

    expect(storedInstant())->toBe('2026-03-05 13:30:00');
});

it('reads back in the application timezone', function () {
    $user = User::factory()->create();
    $event = TransitEvent::factory()->for($user)->create(['occurred_at' => '2026-07-14 09:15:00']);

    $read = $event->fresh()->occurred_at;

    expect($read->timezoneName)->toBe('Europe/Paris')
        ->and($read->format('Y-m-d H:i'))->toBe('2026-07-14 09:15');
});

it('handles the spring DST jump', function () {
    $user = User::factory()->create();

    TransitEvent::factory()->for($user)->create(['occurred_at' => '2026-03-29 01:30:00']);
    expect(storedInstant())->toBe('2026-03-29 00:30:00');

    TransitEvent::factory()->for($user)->create(['occurred_at' => '2026-03-29 03:30:00']);
    expect(storedInstant())->toBe('2026-03-29 01:30:00');
});

it('keeps both 02:30 instants of the autumn DST change distinct', function () {
    $user = User::factory()->create();

    $first = TransitEvent::factory()->for($user)->create(['occurred_at' => Carbon::parse('2026-10-25 02:30:00+02:00')]);
    expect(storedInstant())->toBe('2026-10-25 00:30:00');

    $second = TransitEvent::factory()->for($user)->create(['occurred_at' => Carbon::parse('2026-10-25 02:30:00+01:00')]);
    expect(storedInstant())->toBe('2026-10-25 01:30:00')
        ->and($first->fresh()->occurred_at->format('H:i P'))->toBe('02:30 +02:00')
        ->and($second->fresh()->occurred_at->format('H:i P'))->toBe('02:30 +01:00');
});

it('accepts an immutable Carbon instance in any timezone', function () {
    $user = User::factory()->create();

    TransitEvent::factory()->for($user)->create(['occurred_at' => Carbon::parse('2026-03-05 13:30:00', 'UTC')->toImmutable()]);

    expect(storedInstant())->toBe('2026-03-05 13:30:00');
});
