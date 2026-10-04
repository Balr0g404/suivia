<?php

use App\Models\User;
use App\Services\TransitNightDefault;
use Illuminate\Support\Carbon;

function userWithNight(string $start, string $end): User
{
    return (new User)->forceFill(['night_starts_at' => $start, 'night_ends_at' => $end]);
}

function paris(string $dateTime): Carbon
{
    return Carbon::parse($dateTime, 'Europe/Paris');
}

beforeEach(function () {
    $this->service = new TransitNightDefault;
});

it('uses a window crossing midnight with an inclusive start and exclusive end', function (string $time, bool $expected) {
    $user = userWithNight('23:00:00', '07:00:00');

    expect($this->service->isAsleepByDefault($user, paris("2026-03-05 {$time}")))->toBe($expected);
})->with([
    ['22:59', false],
    ['23:00', true],
    ['23:59', true],
    ['00:00', true],
    ['02:30', true],
    ['06:59', true],
    ['07:00', false],
    ['12:00', false],
]);

it('supports a custom window crossing midnight', function (string $time, bool $expected) {
    $user = userWithNight('22:00:00', '06:00:00');

    expect($this->service->isAsleepByDefault($user, paris("2026-03-05 {$time}")))->toBe($expected);
})->with([
    ['21:59', false],
    ['22:00', true],
    ['05:59', true],
    ['06:00', false],
]);

it('supports a window inside a single day', function (string $time, bool $expected) {
    $user = userWithNight('01:00:00', '05:00:00');

    expect($this->service->isAsleepByDefault($user, paris("2026-03-05 {$time}")))->toBe($expected);
})->with([
    ['00:59', false],
    ['01:00', true],
    ['04:59', true],
    ['05:00', false],
    ['23:30', false],
]);

it('is never asleep when the window start equals its end', function () {
    $user = userWithNight('07:00:00', '07:00:00');

    expect($this->service->isAsleepByDefault($user, paris('2026-03-05 07:00')))->toBeFalse()
        ->and($this->service->isAsleepByDefault($user, paris('2026-03-05 03:00')))->toBeFalse();
});

it('converts an instant given in UTC to Paris time', function () {
    $user = userWithNight('23:00:00', '07:00:00');

    // Winter: 22:30 UTC is 23:30 in Paris. Summer: 21:30 UTC is 23:30 in Paris.
    expect($this->service->isAsleepByDefault($user, Carbon::parse('2026-01-15 22:30:00', 'UTC')))->toBeTrue()
        ->and($this->service->isAsleepByDefault($user, Carbon::parse('2026-01-15 21:30:00', 'UTC')))->toBeFalse()
        ->and($this->service->isAsleepByDefault($user, Carbon::parse('2026-07-15 21:30:00', 'UTC')))->toBeTrue()
        ->and($this->service->isAsleepByDefault($user, Carbon::parse('2026-07-15 20:30:00', 'UTC')))->toBeFalse();
});

it('accepts HH:MM column values as well as HH:MM:SS', function () {
    $user = userWithNight('23:00', '07:00');

    expect($this->service->isAsleepByDefault($user, paris('2026-03-05 03:00')))->toBeTrue();
});
