<?php

use App\Models\TransitEvent;
use App\Models\TransitExcludedDay;
use App\Models\User;
use App\Services\Stats\StatsPeriod;
use App\Services\Transit\TransitStatsQuery;
use Carbon\CarbonImmutable;
use Illuminate\Support\Carbon;

function tWindow(string $from, string $to): StatsPeriod
{
    return StatsPeriod::resolve('custom', $from, $to, CarbonImmutable::parse('2026-10-17'));
}

function voidAt(User $user, string $paris, array $state = []): TransitEvent
{
    return TransitEvent::factory()->for($user)->create(array_merge([
        'type' => 'void', 'occurred_at' => Carbon::parse($paris, 'Europe/Paris'),
        'urgency_level' => 0, 'leak' => false, 'asleep' => false,
        'bristol' => null, 'stool_urgent' => null, 'straining_or_pain' => null, 'blood' => null,
    ], $state));
}

function stoolAt(User $user, string $paris, array $state = []): TransitEvent
{
    return TransitEvent::factory()->for($user)->create(array_merge([
        'type' => 'stool', 'occurred_at' => Carbon::parse($paris, 'Europe/Paris'),
        'urgency_level' => null, 'leak' => null, 'asleep' => null,
        'bristol' => 4, 'stool_urgent' => false, 'straining_or_pain' => false, 'blood' => false,
    ], $state));
}

function dayRows(User $user, string $from, string $to): array
{
    return (new TransitStatsQuery)->days($user, tWindow($from, $to));
}

function byDate(array $rows): array
{
    return array_column($rows, null, 'date');
}

// --- night attachment -----------------------------------------------------------------------

it('attaches a night to its bedtime day across midnight', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-04 23:59', ['asleep' => true]);
    voidAt($user, '2026-03-05 00:01', ['asleep' => true]);
    voidAt($user, '2026-03-05 06:59', ['asleep' => true]);

    $rows = byDate(dayRows($user, '2026-03-01', '2026-03-10'));

    expect(array_keys($rows))->toBe(['2026-03-04'])
        ->and($rows['2026-03-04']['voids'])->toBe(3)->and($rows['2026-03-04']['nocturias'])->toBe(3);
});

it('shifts only asleep voids by twelve hours: noon is a different day', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-05 12:00', ['asleep' => true]);   // 12:00 - 12 h = 00:00 on the 5th
    voidAt($user, '2026-03-05 11:59', ['asleep' => true]);   // 23:59 on the 4th
    voidAt($user, '2026-03-05 00:30', ['asleep' => false]);  // awake: calendar day 5th

    $rows = byDate(dayRows($user, '2026-03-01', '2026-03-10'));

    expect($rows['2026-03-04']['voids'])->toBe(1)->and($rows['2026-03-04']['nocturias'])->toBe(1)
        ->and($rows['2026-03-05']['voids'])->toBe(2)->and($rows['2026-03-05']['nocturias'])->toBe(1);
});

it('does not attach a stool to the night', function () {
    $user = User::factory()->create();
    stoolAt($user, '2026-03-05 02:00');

    expect(array_keys(byDate(dayRows($user, '2026-03-01', '2026-03-10'))))->toBe(['2026-03-05']);
});

it('keeps a night in the window when its morning falls after the last day', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-06 02:00', ['asleep' => true]);  // night of the 5th

    expect(dayRows($user, '2026-03-05', '2026-03-05'))->toHaveCount(1)
        ->and(dayRows($user, '2026-03-06', '2026-03-06'))->toHaveCount(0);
});

// --- tracked days ---------------------------------------------------------------------------

it('counts a day with only stools as tracked with zero voids and ignores empty days', function () {
    $user = User::factory()->create();
    stoolAt($user, '2026-03-03 09:00');

    $rows = byDate(dayRows($user, '2026-03-01', '2026-03-07'));

    expect(array_keys($rows))->toBe(['2026-03-03'])->and($rows['2026-03-03']['voids'])->toBe(0)->and($rows['2026-03-03']['stools'])->toBe(1);
});

it('ignores another users events and events outside the window', function () {
    $user = User::factory()->create();
    voidAt(User::factory()->create(), '2026-03-03 09:00');
    voidAt($user, '2026-02-27 09:00');
    voidAt($user, '2026-03-03 09:00');

    expect(dayRows($user, '2026-03-01', '2026-03-07'))->toHaveCount(1);
});

// --- intervals ------------------------------------------------------------------------------

it('computes day and night intervals independently in real minutes', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-04 08:00');
    voidAt($user, '2026-03-04 10:00');
    voidAt($user, '2026-03-04 13:00');                          // gaps 120, 180 -> 150
    voidAt($user, '2026-03-05 01:00', ['asleep' => true]);       // night of the 4th
    voidAt($user, '2026-03-05 03:30', ['asleep' => true]);       // gap 150

    $row = byDate(dayRows($user, '2026-03-01', '2026-03-10'))['2026-03-04'];

    expect($row['day_interval'])->toBe(150.0)->and($row['night_interval'])->toBe(150.0);
});

it('has no interval for a day with a single void of the kind', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-04 08:00');
    voidAt($user, '2026-03-04 23:30', ['asleep' => true]);

    $row = byDate(dayRows($user, '2026-03-01', '2026-03-10'))['2026-03-04'];

    expect($row['day_interval'])->toBeNull()->and($row['night_interval'])->toBeNull();
});

it('does not compute an interval between an awake and an asleep void', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-04 22:00');
    voidAt($user, '2026-03-04 23:30', ['asleep' => true]);

    $row = byDate(dayRows($user, '2026-03-01', '2026-03-10'))['2026-03-04'];

    expect($row['day_interval'])->toBeNull()->and($row['night_interval'])->toBeNull();
});

it('does not mix intervals across different day keys', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-04 20:00');
    voidAt($user, '2026-03-05 08:00');

    $rows = byDate(dayRows($user, '2026-03-01', '2026-03-10'));

    expect($rows['2026-03-04']['day_interval'])->toBeNull()->and($rows['2026-03-05']['day_interval'])->toBeNull();
});

// --- daylight saving time -------------------------------------------------------------------

it('measures a night interval in elapsed minutes across the spring clock change', function () {
    $user = User::factory()->create();
    // 29 March 2026: Paris jumps from 02:00 to 03:00. 01:30 CET -> 03:30 CEST is only 60 real minutes.
    voidAt($user, '2026-03-29 01:30', ['asleep' => true]);
    voidAt($user, '2026-03-29 03:30', ['asleep' => true]);

    $rows = byDate(dayRows($user, '2026-03-25', '2026-03-31'));

    expect(array_keys($rows))->toBe(['2026-03-28'])->and($rows['2026-03-28']['night_interval'])->toBe(60.0);
});

it('measures a night interval in elapsed minutes across the autumn clock change', function () {
    $user = User::factory()->create();
    // 25 October 2026: Paris goes back from 03:00 to 02:00. 01:30 CEST -> 03:30 CET is 3 real hours.
    voidAt($user, '2026-10-25 01:30', ['asleep' => true]);
    voidAt($user, '2026-10-25 03:30', ['asleep' => true]);

    $rows = byDate(dayRows($user, '2026-10-20', '2026-10-30'));

    expect(array_keys($rows))->toBe(['2026-10-24'])->and($rows['2026-10-24']['night_interval'])->toBe(180.0);
});

it('groups days correctly around the clock changes', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-29 08:00');
    voidAt($user, '2026-03-29 23:30');
    voidAt($user, '2026-10-25 08:00');

    $spring = byDate(dayRows($user, '2026-03-28', '2026-03-30'));
    $autumn = byDate(dayRows($user, '2026-10-24', '2026-10-26'));

    expect($spring['2026-03-29']['voids'])->toBe(2)->and($autumn['2026-10-25']['voids'])->toBe(1);
});

// --- per-day counters -----------------------------------------------------------------------

it('counts the per-day indicators', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-04 08:00', ['urgency_level' => 3, 'leak' => true]);
    voidAt($user, '2026-03-04 12:00', ['urgency_level' => 4]);
    voidAt($user, '2026-03-04 14:00', ['urgency_level' => 2]);
    stoolAt($user, '2026-03-04 09:00', ['bristol' => 3]);
    stoolAt($user, '2026-03-04 18:00', ['bristol' => 6, 'stool_urgent' => true, 'straining_or_pain' => true, 'blood' => true]);

    $row = byDate(dayRows($user, '2026-03-01', '2026-03-10'))['2026-03-04'];

    expect($row)->toMatchArray([
        'voids' => 3, 'nocturias' => 0, 'urgent_episodes' => 2, 'urgency_sum' => 9, 'leaks' => 1,
        'stools' => 2, 'bristol_sum' => 9, 'normal_stools' => 1, 'urgent_stools' => 1, 'pain_stools' => 1, 'blood_stools' => 1,
    ]);
});

// --- series ---------------------------------------------------------------------------------

it('builds a calendar series with untracked days', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-02 08:00');
    stoolAt($user, '2026-03-04 08:00');
    $query = new TransitStatsQuery;
    $period = tWindow('2026-03-01', '2026-03-05');

    $series = $query->series($query->days($user, $period), $period);

    expect($series)->toHaveCount(5)
        ->and(array_column($series, 'tracked'))->toBe([false, true, false, true, false])
        ->and(array_column($series, 'voids'))->toBe([0, 1, 0, 0, 0])
        ->and(array_column($series, 'stools'))->toBe([0, 0, 0, 1, 0]);
});

// --- summary --------------------------------------------------------------------------------

/** Known window 2026-03-02..2026-03-07: five tracked days, one untracked. */
function knownTransitWindow(): User
{
    $user = User::factory()->create();
    voidAt($user, '2026-03-02 08:00', ['urgency_level' => 0]);
    voidAt($user, '2026-03-02 10:00', ['urgency_level' => 2]);
    stoolAt($user, '2026-03-02 09:00', ['bristol' => 4]);
    stoolAt($user, '2026-03-03 09:00', ['bristol' => 6, 'stool_urgent' => true, 'straining_or_pain' => true]);
    voidAt($user, '2026-03-04 08:00', ['urgency_level' => 3, 'leak' => true]);
    voidAt($user, '2026-03-04 12:00', ['urgency_level' => 4]);
    voidAt($user, '2026-03-05 02:00', ['urgency_level' => 0, 'asleep' => true]);   // night of the 4th
    stoolAt($user, '2026-03-05 10:00', ['bristol' => 4]);
    voidAt($user, '2026-03-06 08:00', ['urgency_level' => 1]);

    return $user;
}

it('summarises the known window', function () {
    $query = new TransitStatsQuery;
    $user = knownTransitWindow();

    $summary = $query->summary($query->days($user, tWindow('2026-03-02', '2026-03-07')), 6);

    expect($summary)->toBe([
        'window_days' => 6, 'tracked_days' => 5, 'excluded_days' => 0, 'untracked_days' => 1,
        'voids' => ['total' => 6, 'avg' => 1.2, 'sd' => 1.3],
        'stools' => ['total' => 3, 'avg' => 0.6, 'sd' => 0.5],
        'nocturias_avg' => 0.2, 'urgent_episodes_avg' => 0.4, 'leaks_avg' => 0.2,
        'urgency_avg' => 1.7,
        'day_interval_min' => 180.0, 'night_interval_min' => null,
        'bristol_avg' => 4.7,
        'normal_share' => 66.7, 'urgent_share' => 33.3, 'pain_share' => 33.3, 'blood_share' => 0.0,
    ]);
});

it('has a null standard deviation with a single tracked day', function () {
    $query = new TransitStatsQuery;
    $user = User::factory()->create();
    voidAt($user, '2026-03-02 08:00');

    $summary = $query->summary($query->days($user, tWindow('2026-03-01', '2026-03-07')), 7);

    expect($summary['tracked_days'])->toBe(1)->and($summary['voids'])->toBe(['total' => 1, 'avg' => 1.0, 'sd' => null])
        ->and($summary['stools'])->toBe(['total' => 0, 'avg' => 0.0, 'sd' => null])
        ->and($summary['bristol_avg'])->toBeNull()->and($summary['normal_share'])->toBeNull();
});

it('returns null figures for a window without any event', function () {
    $query = new TransitStatsQuery;

    $summary = $query->summary($query->days(User::factory()->create(), tWindow('2026-03-01', '2026-03-07')), 7);

    expect($summary)->toBe([
        'window_days' => 7, 'tracked_days' => 0, 'excluded_days' => 0, 'untracked_days' => 7,
        'voids' => ['total' => 0, 'avg' => null, 'sd' => null],
        'stools' => ['total' => 0, 'avg' => null, 'sd' => null],
        'nocturias_avg' => null, 'urgent_episodes_avg' => null, 'leaks_avg' => null, 'urgency_avg' => null,
        'day_interval_min' => null, 'night_interval_min' => null,
        'bristol_avg' => null, 'normal_share' => null, 'urgent_share' => null, 'pain_share' => null, 'blood_share' => null,
    ]);
});

it('averages the daily intervals, counting each day once', function () {
    $query = new TransitStatsQuery;
    $user = User::factory()->create();
    voidAt($user, '2026-03-02 08:00');
    voidAt($user, '2026-03-02 09:00');                           // day 02: one gap of 60
    voidAt($user, '2026-03-03 08:00');
    voidAt($user, '2026-03-03 10:00');
    voidAt($user, '2026-03-03 14:00');                           // day 03: gaps 120, 240 -> 180

    $summary = $query->summary($query->days($user, tWindow('2026-03-01', '2026-03-07')), 7);

    expect($summary['day_interval_min'])->toBe(120.0);          // (60 + 180) / 2, not the pooled 140
});

// --- excluded days --------------------------------------------------------------------------

function excludeDay(User $user, string $date): void
{
    TransitExcludedDay::factory()->for($user)->create(['date' => $date]);
}

it('leaves an excluded day out', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-04 08:00');
    voidAt($user, '2026-03-05 08:00');
    stoolAt($user, '2026-03-05 09:00');
    excludeDay($user, '2026-03-05');

    expect(array_column(dayRows($user, '2026-03-01', '2026-03-10'), 'date'))->toBe(['2026-03-04']);
});

it('leaves out the whole night of an excluded day, but not the next morning', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-04 22:00');
    voidAt($user, '2026-03-05 03:00', ['asleep' => true]);   // night of the 4th
    voidAt($user, '2026-03-05 09:00');
    excludeDay($user, '2026-03-04');

    $rows = byDate(dayRows($user, '2026-03-01', '2026-03-10'));

    expect(array_keys($rows))->toBe(['2026-03-05'])
        ->and($rows['2026-03-05']['voids'])->toBe(1)->and($rows['2026-03-05']['nocturias'])->toBe(0);
});

it('ignores the days excluded by another user', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-05 08:00');
    excludeDay(User::factory()->create(), '2026-03-05');

    expect(dayRows($user, '2026-03-01', '2026-03-10'))->toHaveCount(1)
        ->and((new TransitStatsQuery)->excludedDates($user, tWindow('2026-03-01', '2026-03-10')))->toBe([]);
});

it('lists the excluded dates of the window in order', function () {
    $user = User::factory()->create();
    foreach (['2026-03-10', '2026-03-01', '2026-02-28', '2026-03-11'] as $date) {
        excludeDay($user, $date);
    }

    expect((new TransitStatsQuery)->excludedDates($user, tWindow('2026-03-01', '2026-03-10')))
        ->toBe(['2026-03-01', '2026-03-10']);
});

it('counts excluded days apart from untracked ones and flags them in the series', function () {
    $user = User::factory()->create();
    voidAt($user, '2026-03-02 08:00');
    voidAt($user, '2026-03-03 08:00');
    voidAt($user, '2026-03-04 08:00');
    excludeDay($user, '2026-03-04');                         // with an event
    excludeDay($user, '2026-03-05');                         // without any event
    $query = new TransitStatsQuery;
    $period = tWindow('2026-03-01', '2026-03-10');
    $days = $query->days($user, $period);
    $excluded = $query->excludedDates($user, $period);

    $summary = $query->summary($days, 10, count($excluded));
    $series = byDate($query->series($days, $period, $excluded));

    expect($summary['tracked_days'])->toBe(2)->and($summary['excluded_days'])->toBe(2)->and($summary['untracked_days'])->toBe(6)
        ->and($summary['voids']['total'])->toBe(2)
        ->and($series['2026-03-04'])->toBe(['date' => '2026-03-04', 'tracked' => false, 'excluded' => true, 'voids' => 0, 'nocturias' => 0, 'stools' => 0])
        ->and($series['2026-03-05']['excluded'])->toBeTrue()
        ->and($series['2026-03-02']['excluded'])->toBeFalse()->and($series['2026-03-06']['excluded'])->toBeFalse();
});
