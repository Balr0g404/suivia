<?php

use App\Models\TransitEvent;
use App\Models\TransitExcludedDay;
use App\Models\TransitIntervention;
use App\Models\User;
use App\Services\Transit\InterventionComparison;
use App\Services\Transit\TransitStatsQuery;
use Carbon\CarbonImmutable;
use Illuminate\Support\Carbon;

function cmpToday(string $date = '2026-03-28'): CarbonImmutable
{
    return CarbonImmutable::parse($date);
}

function cmpIntervention(User $user, string $start, ?string $end, string $name = 'Probiotique'): TransitIntervention
{
    return TransitIntervention::factory()->for($user)->create(['name' => $name, 'starts_on' => $start, 'ends_on' => $end]);
}

function voids(User $user, string $date, int $count, array $state = []): void
{
    for ($i = 0; $i < $count; $i++) {
        TransitEvent::factory()->for($user)->create(array_merge([
            'type' => 'void', 'occurred_at' => Carbon::parse("{$date} ".sprintf('%02d:00', 8 + $i), 'Europe/Paris'),
            'urgency_level' => 0, 'leak' => false, 'asleep' => false,
            'bristol' => null, 'stool_urgent' => null, 'straining_or_pain' => null, 'blood' => null,
        ], $state));
    }
}

function compareWith(User $user, TransitIntervention $row, int $before = 7, ?CarbonImmutable $today = null): array
{
    return (new InterventionComparison(new TransitStatsQuery))->compare($user, $row, $before, $today ?? cmpToday());
}

/** Intervention 15–21 March; before = 8–14, after = 22–28 (7 days). */
function knownComparison(): array
{
    $user = User::factory()->create();
    $row = cmpIntervention($user, '2026-03-15', '2026-03-21');
    foreach (['2026-03-08', '2026-03-09', '2026-03-10'] as $day) {
        voids($user, $day, 4);                      // before: 3 tracked days x 4 voids
    }
    voids($user, '2026-03-15', 2);
    voids($user, '2026-03-16', 2);                   // during: 2 tracked days x 2 voids
    voids($user, '2026-03-22', 3);                   // after: 1 tracked day x 3 voids

    return [$user, $row];
}

it('computes the three windows around an ended intervention', function () {
    [$user, $row] = knownComparison();

    $result = compareWith($user, $row);

    expect($result['before_days'])->toBe(7)
        ->and($result['windows']['before']['from'])->toBe('2026-03-08')->and($result['windows']['before']['to'])->toBe('2026-03-14')
        ->and($result['windows']['during']['from'])->toBe('2026-03-15')->and($result['windows']['during']['to'])->toBe('2026-03-21')
        ->and($result['windows']['after']['from'])->toBe('2026-03-22')->and($result['windows']['after']['to'])->toBe('2026-03-28')
        ->and($result['windows']['before']['summary']['voids']['avg'])->toBe(4.0)
        ->and($result['windows']['during']['summary']['voids']['avg'])->toBe(2.0)
        ->and($result['windows']['after']['summary']['voids']['avg'])->toBe(3.0);
});

it('computes absolute and percentage deltas against the before window', function () {
    [$user, $row] = knownComparison();

    $deltas = compareWith($user, $row)['deltas'];

    expect($deltas['during']['voids_avg'])->toBe(['base' => 4.0, 'value' => 2.0, 'abs' => -2.0, 'pct' => -50.0])
        ->and($deltas['after']['voids_avg'])->toBe(['base' => 4.0, 'value' => 3.0, 'abs' => -1.0, 'pct' => -25.0]);
});

it('has a null percentage when the base is zero but keeps the absolute delta', function () {
    [$user, $row] = knownComparison();
    voids($user, '2026-03-15', 0);
    TransitEvent::factory()->for($user)->create([
        'type' => 'void', 'occurred_at' => Carbon::parse('2026-03-16 02:00', 'Europe/Paris'),
        'urgency_level' => 0, 'leak' => false, 'asleep' => true,
        'bristol' => null, 'stool_urgent' => null, 'straining_or_pain' => null, 'blood' => null,
    ]);

    $delta = compareWith($user, $row)['deltas']['during']['nocturias_avg'];

    expect($delta['base'])->toBe(0.0)->and($delta['value'])->toBe(0.5)->and($delta['abs'])->toBe(0.5)->and($delta['pct'])->toBeNull();
});

it('has null deltas when an indicator is unavailable on either side', function () {
    [$user, $row] = knownComparison();

    $delta = compareWith($user, $row)['deltas']['during']['night_interval_min'];

    expect($delta['abs'])->toBeNull()->and($delta['pct'])->toBeNull();
});

it('flags low data under seven tracked days', function () {
    [$user, $row] = knownComparison();

    expect(compareWith($user, $row)['low_data'])->toBe(['before' => true, 'during' => true, 'after' => true]);
});

it('does not flag low data with seven tracked days', function () {
    $user = User::factory()->create();
    $row = cmpIntervention($user, '2026-03-15', '2026-03-21');
    foreach (range(8, 14) as $d) {
        voids($user, sprintf('2026-03-%02d', $d), 1);
    }

    expect(compareWith($user, $row)['low_data']['before'])->toBeFalse();
});

it('treats an open-ended intervention as running until today and has no after window', function () {
    $user = User::factory()->create();
    $row = cmpIntervention($user, '2026-03-15', null);
    voids($user, '2026-03-16', 2);

    $result = compareWith($user, $row, 7, cmpToday('2026-03-20'));

    expect($result['windows']['during']['to'])->toBe('2026-03-20')->and($result['windows']['after'])->toBeNull()
        ->and($result['low_data']['after'])->toBeFalse();
});

it('has no after window for an intervention ending today', function () {
    $user = User::factory()->create();
    $row = cmpIntervention($user, '2026-03-15', '2026-03-20');

    $result = compareWith($user, $row, 7, cmpToday('2026-03-20'));

    expect($result['windows']['during']['to'])->toBe('2026-03-20')->and($result['windows']['after'])->toBeNull();
});

it('truncates the after window to today', function () {
    $user = User::factory()->create();
    $row = cmpIntervention($user, '2026-03-15', '2026-03-21');

    $result = compareWith($user, $row, 14, cmpToday('2026-03-24'));

    expect($result['windows']['after']['from'])->toBe('2026-03-22')->and($result['windows']['after']['to'])->toBe('2026-03-24');
});

it('has no during or after window for a future intervention but keeps before', function () {
    $user = User::factory()->create();
    $row = cmpIntervention($user, '2026-04-10', null);

    $result = compareWith($user, $row, 7, cmpToday('2026-03-28'));

    expect($result['windows']['during'])->toBeNull()->and($result['windows']['after'])->toBeNull()
        ->and($result['windows']['before']['from'])->toBe('2026-04-03')->and($result['windows']['before']['to'])->toBe('2026-04-09');
});

it('lists other interventions overlapping any window and ignores distant ones and itself', function () {
    $user = User::factory()->create();
    $row = cmpIntervention($user, '2026-03-15', '2026-03-21', 'Cible');
    cmpIntervention($user, '2026-03-10', '2026-03-16', 'Chevauche avant et pendant');
    cmpIntervention($user, '2026-03-26', null, 'Chevauche après');
    cmpIntervention($user, '2025-01-01', '2025-02-01', 'Lointaine');
    cmpIntervention(User::factory()->create(), '2026-03-15', '2026-03-21', 'Autre utilisateur');

    $overlaps = compareWith($user, $row)['overlaps'];

    expect(array_column($overlaps, 'name'))->toEqualCanonicalizing(['Chevauche avant et pendant', 'Chevauche après']);
});

it('counts an intervention that touches a window by a single day as overlapping', function () {
    $user = User::factory()->create();
    $row = cmpIntervention($user, '2026-03-15', '2026-03-21', 'Cible');
    cmpIntervention($user, '2026-02-01', '2026-03-08', 'Touche le premier jour de avant');

    expect(array_column(compareWith($user, $row)['overlaps'], 'name'))->toBe(['Touche le premier jour de avant']);
});

it('exposes the intervention summary and does not mix other users events', function () {
    [$user, $row] = knownComparison();
    voids(User::factory()->create(), '2026-03-09', 10);

    $result = compareWith($user, $row);

    expect($result['intervention'])->toBe(['id' => $row->id, 'name' => 'Probiotique', 'kind' => 'probiotic', 'starts_on' => '2026-03-15', 'ends_on' => '2026-03-21'])
        ->and($result['windows']['before']['summary']['voids']['total'])->toBe(12);
});

it('leaves excluded days out of the compared windows', function () {
    [$user, $row] = knownComparison();
    voids($user, '2026-03-11', 14);
    TransitExcludedDay::factory()->for($user)->create(['date' => '2026-03-11']);

    $before = compareWith($user, $row)['windows']['before']['summary'];

    expect($before['voids']['avg'])->toBe(4.0)->and($before['tracked_days'])->toBe(3)
        ->and($before['excluded_days'])->toBe(1)->and($before['untracked_days'])->toBe(3);
});
