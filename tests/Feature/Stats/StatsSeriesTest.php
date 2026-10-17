<?php

use App\Models\CalorieBudget;
use App\Models\FoodEntry;
use App\Models\User;
use App\Services\Stats\StatsPeriod;
use App\Services\Stats\StatsQuery;
use Carbon\CarbonImmutable;

function week(string $from = '2026-03-01', string $to = '2026-03-07'): StatsPeriod
{
    return StatsPeriod::resolve('custom', $from, $to, CarbonImmutable::parse('2026-10-17'));
}

function eat(User $user, string $date, string $name, float $quantity, float $per100g, ?string $label = null): FoodEntry
{
    return FoodEntry::factory()->for($user)->create([
        'date' => $date, 'name' => $name, 'quantity_g' => $quantity, 'kcal_per_100g' => $per100g, 'label' => $label,
    ]);
}

function budget(User $user, int $kcal, string $from): CalorieBudget
{
    return CalorieBudget::factory()->for($user)->create(['daily_kcal' => $kcal, 'effective_from' => $from]);
}

/** A known data set: budget 2000 from Mar 1, 1800 from Mar 4; four tracked days out of seven. */
function knownWeek(): User
{
    $user = User::factory()->create();
    budget($user, 2000, '2026-03-01');
    budget($user, 1800, '2026-03-04');

    eat($user, '2026-03-02', 'Pomme', 200, 50);   // 100.00
    eat($user, '2026-03-02', 'Pain', 100, 250);   // 250.00  -> 350.00
    eat($user, '2026-03-03', 'Riz', 1000, 200);   // 2000.00 (exactly the budget)
    eat($user, '2026-03-04', 'Pizza', 500, 440);  // 2200.00 (over 1800)
    eat($user, '2026-03-06', 'Soupe', 300, 100);  // 300.00

    return $user;
}

it('returns one row per calendar day with kcal null on untracked days', function () {
    $series = (new StatsQuery)->series(knownWeek(), week());

    expect($series)->toHaveCount(7)
        ->and(array_column($series, 'date'))->toBe([
            '2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07',
        ])
        ->and(array_map(fn ($row) => $row['kcal'] === null ? null : (float) $row['kcal'], $series))
        ->toBe([null, 350.0, 2000.0, 2200.0, null, 300.0, null])
        ->and(array_column($series, 'entries'))->toBe([0, 2, 1, 1, 0, 1, 0]);
});

it('applies the budget in force on each day, switching mid-period', function () {
    $series = (new StatsQuery)->series(knownWeek(), week());

    expect(array_column($series, 'budget'))->toBe([2000, 2000, 2000, 1800, 1800, 1800, 1800]);
});

it('has no budget before the first one takes effect', function () {
    $user = User::factory()->create();
    budget($user, 1900, '2026-03-03');
    eat($user, '2026-03-02', 'Pomme', 100, 100);

    $series = (new StatsQuery)->series($user, week('2026-03-01', '2026-03-04'));

    expect(array_column($series, 'budget'))->toBe([null, null, 1900, 1900]);
});

it('ignores another users entries and budgets', function () {
    $user = knownWeek();
    $other = User::factory()->create();
    budget($other, 1000, '2026-03-01');
    eat($other, '2026-03-05', 'Gâteau', 500, 400);

    $series = (new StatsQuery)->series($user, week());

    expect($series[4]['kcal'])->toBeNull()->and($series[4]['budget'])->toBe(1800);
});

it('sums the per-entry rounded calories', function () {
    $user = User::factory()->create();
    eat($user, '2026-03-02', 'A', 30, 3.33);  // 0.999 -> 1.00
    eat($user, '2026-03-02', 'B', 30, 3.33);  // 1.00

    $series = (new StatsQuery)->series($user, week());

    expect((float) $series[1]['kcal'])->toBe(2.0);
});

it('summarises the known week', function () {
    $query = new StatsQuery;
    $summary = $query->summary($query->series(knownWeek(), week()));

    expect($summary)->toBe([
        'window_days' => 7,
        'tracked_days' => 4,
        'untracked_days' => 3,
        'avg_kcal' => 1212.5,
        'min' => ['date' => '2026-03-06', 'kcal' => 300.0],
        'max' => ['date' => '2026-03-04', 'kcal' => 2200.0],
        'days_over' => 1,
        'days_with_budget' => 4,
        'cumulative_gap' => 2750.0,
        'avg_budget' => 1900.0,
    ]);
});

it('does not count a day exactly at budget as over', function () {
    $user = User::factory()->create();
    budget($user, 2000, '2026-03-01');
    eat($user, '2026-03-02', 'Riz', 1000, 200);

    $query = new StatsQuery;
    $summary = $query->summary($query->series($user, week()));

    expect($summary['days_over'])->toBe(0)->and($summary['cumulative_gap'])->toBe(0.0);
});

it('excludes tracked days without a budget from the gap but keeps them in the averages', function () {
    $user = User::factory()->create();
    budget($user, 2000, '2026-03-03');
    eat($user, '2026-03-02', 'Pomme', 100, 100);  // 100, no budget yet
    eat($user, '2026-03-04', 'Riz', 500, 200);    // 1000, budget 2000

    $query = new StatsQuery;
    $summary = $query->summary($query->series($user, week()));

    expect($summary['tracked_days'])->toBe(2)
        ->and($summary['avg_kcal'])->toBe(550.0)
        ->and($summary['days_with_budget'])->toBe(1)
        ->and($summary['cumulative_gap'])->toBe(1000.0)
        ->and($summary['avg_budget'])->toBe(2000.0);
});

it('returns null figures for a window without any entry', function () {
    $user = User::factory()->create();
    budget($user, 2000, '2026-01-01');

    $query = new StatsQuery;
    $summary = $query->summary($query->series($user, week()));

    expect($summary)->toBe([
        'window_days' => 7, 'tracked_days' => 0, 'untracked_days' => 7,
        'avg_kcal' => null, 'min' => null, 'max' => null,
        'days_over' => 0, 'days_with_budget' => 0, 'cumulative_gap' => null, 'avg_budget' => null,
    ]);
});

it('breaks min and max ties on the oldest day', function () {
    $user = User::factory()->create();
    eat($user, '2026-03-02', 'A', 100, 100);
    eat($user, '2026-03-05', 'B', 100, 100);

    $query = new StatsQuery;
    $summary = $query->summary($query->series($user, week()));

    expect($summary['min']['date'])->toBe('2026-03-02')->and($summary['max']['date'])->toBe('2026-03-02');
});

it('handles a one-day window', function () {
    $user = knownWeek();

    $query = new StatsQuery;
    $series = $query->series($user, week('2026-03-04', '2026-03-04'));
    $summary = $query->summary($series);

    expect($series)->toHaveCount(1)->and($summary['avg_kcal'])->toBe(2200.0)->and($summary['window_days'])->toBe(1);
});
