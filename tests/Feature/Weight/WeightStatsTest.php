<?php

use App\Models\User;
use App\Models\WeightEntry;
use App\Services\Stats\StatsPeriod;
use App\Services\Weight\WeightStats;
use App\Support\CalendarDay;

function weighOn(User $user, int $daysAgo, float $kg): WeightEntry
{
    return WeightEntry::factory()->for($user)->create([
        'date' => CalendarDay::today()->subDays($daysAgo)->toDateString(), 'weight_kg' => $kg,
    ]);
}

/** Known history: 80.0 (20 d ago), 79.2 (13 d), 79.6 (6 d), 78.0 (today). */
function knownHistory(): User
{
    $user = User::factory()->create();
    weighOn($user, 20, 80.0);
    weighOn($user, 13, 79.2);
    weighOn($user, 6, 79.6);
    weighOn($user, 0, 78.0);

    return $user;
}

it('returns the whole history ascending with the delta to the previous weighing', function () {
    $history = (new WeightStats)->history(knownHistory());

    expect(array_column($history, 'weight_kg'))->toBe([80.0, 79.2, 79.6, 78.0])
        ->and(array_column($history, 'delta_kg'))->toBe([null, -0.8, 0.4, -1.6]);
});

it('does not mix another users weighings in', function () {
    $user = knownHistory();
    weighOn(User::factory()->create(), 3, 60.0);

    expect((new WeightStats)->history($user))->toHaveCount(4);
});

it('finds the latest weighing and its age', function () {
    $stats = new WeightStats;
    $user = knownHistory();

    expect($stats->latest($stats->history($user)))->toBe([
        'date' => CalendarDay::today()->toDateString(), 'weight_kg' => 78.0, 'days_ago' => 0,
    ]);
});

it('has no latest weighing without history', function () {
    $stats = new WeightStats;

    expect($stats->latest($stats->history(User::factory()->create())))->toBeNull();
});

it('resolves the periods, with "all" starting at the first weighing', function () {
    $stats = new WeightStats;
    $user = knownHistory();

    expect($stats->period($user, '30')->days())->toBe(30)
        ->and($stats->period($user, '90')->days())->toBe(90)
        ->and($stats->period($user, '12m')->key)->toBe('12m')
        ->and($stats->period($user, 'all')->from->toDateString())->toBe(CalendarDay::today()->subDays(20)->toDateString())
        ->and($stats->period($user, 'all')->days())->toBe(21);
});

it('falls back to thirty days for "all" without any weighing', function () {
    $stats = new WeightStats;

    expect($stats->period(User::factory()->create(), 'all')->days())->toBe(30);
});

it('keeps only the weighings inside the window but keeps the delta from before it', function () {
    $stats = new WeightStats;
    $user = knownHistory();
    $history = $stats->history($user);

    $window = $stats->window($history, $stats->period($user, '30'));
    expect($window)->toHaveCount(4);

    $recent = $stats->window($history, new StatsPeriod(
        'custom', CalendarDay::today()->subDays(10), CalendarDay::today(),
    ));
    expect(array_column($recent, 'weight_kg'))->toBe([79.6, 78.0])
        ->and($recent[0]['delta_kg'])->toBe(0.4);
});

it('summarises a window', function () {
    $stats = new WeightStats;
    $user = knownHistory();
    $window = $stats->window($stats->history($user), $stats->period($user, '30'));
    $today = CalendarDay::today();

    expect($stats->summary($window))->toBe([
        'count' => 4,
        'first' => ['date' => $today->subDays(20)->toDateString(), 'weight_kg' => 80.0],
        'last' => ['date' => $today->toDateString(), 'weight_kg' => 78.0],
        'change_kg' => -2.0,
        'min' => ['date' => $today->toDateString(), 'weight_kg' => 78.0],
        'max' => ['date' => $today->subDays(20)->toDateString(), 'weight_kg' => 80.0],
        'avg_kg' => 79.2,
    ]);
});

it('has no change with a single weighing and null figures when empty', function () {
    $stats = new WeightStats;
    $user = User::factory()->create();
    weighOn($user, 2, 70.0);

    $single = $stats->summary($stats->window($stats->history($user), $stats->period($user, '30')));
    expect($single['count'])->toBe(1)->and($single['change_kg'])->toBeNull()->and($single['avg_kg'])->toBe(70.0);

    expect($stats->summary([]))->toBe([
        'count' => 0, 'first' => null, 'last' => null, 'change_kg' => null, 'min' => null, 'max' => null, 'avg_kg' => null,
    ]);
});

it('breaks min and max ties on the oldest weighing', function () {
    $stats = new WeightStats;
    $user = User::factory()->create();
    weighOn($user, 5, 70.0);
    weighOn($user, 1, 70.0);

    $summary = $stats->summary($stats->window($stats->history($user), $stats->period($user, '30')));

    expect($summary['min']['date'])->toBe(CalendarDay::today()->subDays(5)->toDateString())
        ->and($summary['max']['date'])->toBe(CalendarDay::today()->subDays(5)->toDateString());
});
