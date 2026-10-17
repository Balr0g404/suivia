<?php

use App\Services\Stats\StatsPeriod;
use Carbon\CarbonImmutable;

function periodAt(string $key, ?string $from = null, ?string $to = null): StatsPeriod
{
    return StatsPeriod::resolve($key, $from, $to, CarbonImmutable::parse('2026-10-17'));
}

it('resolves the rolling day periods ending today', function (string $key, string $from, int $days) {
    $period = periodAt($key);

    expect($period->key)->toBe($key)
        ->and($period->from->toDateString())->toBe($from)
        ->and($period->to->toDateString())->toBe('2026-10-17')
        ->and($period->days())->toBe($days);
})->with([
    '7 days' => ['7', '2026-10-11', 7],
    '30 days' => ['30', '2026-09-18', 30],
    '90 days' => ['90', '2026-07-20', 90],
]);

it('resolves twelve months from the first day of the month eleven months ago', function () {
    $period = periodAt('12m');

    expect($period->from->toDateString())->toBe('2025-11-01')
        ->and($period->to->toDateString())->toBe('2026-10-17')
        ->and($period->days())->toBe(351);
});

it('resolves twelve months across a year boundary', function () {
    $period = StatsPeriod::resolve('12m', null, null, CarbonImmutable::parse('2026-01-05'));

    expect($period->from->toDateString())->toBe('2025-02-01');
});

it('resolves a custom period with inclusive bounds', function () {
    $period = periodAt('custom', '2026-03-01', '2026-03-07');

    expect($period->from->toDateString())->toBe('2026-03-01')
        ->and($period->to->toDateString())->toBe('2026-03-07')
        ->and($period->days())->toBe(7);
});

it('counts a single custom day as one day', function () {
    expect(periodAt('custom', '2026-03-01', '2026-03-01')->days())->toBe(1);
});

it('refuses an unknown key and an incomplete or inverted custom window', function (string $key, ?string $from, ?string $to) {
    expect(fn () => periodAt($key, $from, $to))->toThrow(InvalidArgumentException::class);
})->with([
    'unknown' => ['15', null, null],
    'custom without dates' => ['custom', null, null],
    'custom without end' => ['custom', '2026-03-01', null],
    'inverted' => ['custom', '2026-03-07', '2026-03-01'],
    'garbage' => ['custom', 'hier', 'demain'],
]);
