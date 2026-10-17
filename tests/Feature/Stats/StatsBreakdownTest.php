<?php

use App\Enums\Meal;
use App\Models\FoodEntry;
use App\Models\User;
use App\Services\Stats\StatsPeriod;
use App\Services\Stats\StatsQuery;
use Carbon\CarbonImmutable;

function bWindow(string $from, string $to): StatsPeriod
{
    return StatsPeriod::resolve('custom', $from, $to, CarbonImmutable::parse('2026-10-17'));
}

function bEat(User $user, string $date, string $name, float $quantity, float $kcal100, ?string $label = null, array $macros = []): FoodEntry
{
    return FoodEntry::factory()->for($user)->create(array_merge([
        'date' => $date, 'name' => $name, 'quantity_g' => $quantity, 'kcal_per_100g' => $kcal100, 'label' => $label, 'meal' => Meal::fromLabel($label)->value,
        'protein_per_100g' => null, 'carbs_per_100g' => null, 'fat_per_100g' => null,
    ], $macros));
}

// --- macros ---------------------------------------------------------------------------------

it('averages macros over the entries that have them and flags partial data', function () {
    $user = User::factory()->create();
    bEat($user, '2026-03-02', 'A', 200, 100, null, ['protein_per_100g' => 10, 'carbs_per_100g' => 20]); // p 20, c 40
    bEat($user, '2026-03-02', 'B', 100, 100, null, ['protein_per_100g' => 5, 'fat_per_100g' => 2]);     // p 5, f 2
    bEat($user, '2026-03-04', 'C', 100, 100);                                                           // none

    $macros = (new StatsQuery)->macros($user, bWindow('2026-03-01', '2026-03-07'));

    expect($macros['entries_count'])->toBe(3)
        ->and($macros['protein'])->toBe(['total' => 25.0, 'counted' => 2, 'partial' => true, 'days_with_macro' => 1, 'avg_per_day' => 25.0])
        ->and($macros['carbs'])->toBe(['total' => 40.0, 'counted' => 1, 'partial' => true, 'days_with_macro' => 1, 'avg_per_day' => 40.0])
        ->and($macros['fat'])->toBe(['total' => 2.0, 'counted' => 1, 'partial' => true, 'days_with_macro' => 1, 'avg_per_day' => 2.0]);
});

it('divides a macro by the days that recorded it', function () {
    $user = User::factory()->create();
    bEat($user, '2026-03-02', 'A', 100, 100, null, ['protein_per_100g' => 10]); // 10
    bEat($user, '2026-03-03', 'B', 100, 100, null, ['protein_per_100g' => 20]); // 20
    bEat($user, '2026-03-04', 'C', 100, 100);                                   // no macro that day

    $protein = (new StatsQuery)->macros($user, bWindow('2026-03-01', '2026-03-07'))['protein'];

    expect($protein['days_with_macro'])->toBe(2)->and($protein['avg_per_day'])->toBe(15.0)->and($protein['partial'])->toBeTrue();
});

it('reports null, not zero, for a macro recorded nowhere and no partial flag when complete', function () {
    $user = User::factory()->create();
    bEat($user, '2026-03-02', 'A', 100, 100, null, ['protein_per_100g' => 10, 'carbs_per_100g' => 10, 'fat_per_100g' => 10]);

    $macros = (new StatsQuery)->macros($user, bWindow('2026-03-01', '2026-03-07'));
    expect($macros['protein']['partial'])->toBeFalse();

    $empty = (new StatsQuery)->macros(User::factory()->create(), bWindow('2026-03-01', '2026-03-07'));
    expect($empty['entries_count'])->toBe(0)
        ->and($empty['protein'])->toBe(['total' => null, 'counted' => 0, 'partial' => false, 'days_with_macro' => 0, 'avg_per_day' => null]);
});

// --- foods ----------------------------------------------------------------------------------

it('groups foods case-insensitively with the most frequent spelling and ranks them', function () {
    $user = User::factory()->create();
    bEat($user, '2026-03-02', 'Pomme', 200, 50);   // 100
    bEat($user, '2026-03-03', 'pomme', 100, 50);   // 50
    bEat($user, '2026-03-04', 'Pomme', 100, 50);   // 50  -> Pomme x3, 400 g, 200 kcal, density 50
    bEat($user, '2026-03-02', 'Pizza', 500, 440);  // 2200, density 440
    bEat($user, '2026-03-05', 'Huile', 10, 900);   // 90, density 900

    $foods = (new StatsQuery)->foods($user, bWindow('2026-03-01', '2026-03-07'));

    expect(array_column($foods['by_kcal'], 'name'))->toBe(['Pizza', 'Pomme', 'Huile'])
        ->and(array_column($foods['by_frequency'], 'name'))->toBe(['Pomme', 'Pizza', 'Huile'])
        ->and(array_column($foods['by_density'], 'name'))->toBe(['Huile', 'Pizza', 'Pomme'])
        ->and($foods['by_kcal'][1])->toBe(['name' => 'Pomme', 'occurrences' => 3, 'total_g' => 400.0, 'total_kcal' => 200.0, 'density' => 50.0]);
});

it('treats names that differ by accents as different foods', function () {
    $user = User::factory()->create();
    bEat($user, '2026-03-02', 'Pates', 100, 100);
    bEat($user, '2026-03-02', 'Pâtes', 100, 100);

    $foods = (new StatsQuery)->foods($user, bWindow('2026-03-01', '2026-03-07'));

    expect($foods['by_kcal'])->toHaveCount(2);
});

it('computes the effective density from totals, not from an average of densities', function () {
    $user = User::factory()->create();
    bEat($user, '2026-03-02', 'Mix', 100, 100);  // 100 kcal / 100 g
    bEat($user, '2026-03-03', 'Mix', 300, 200);  // 600 kcal / 300 g  -> 700 kcal / 400 g = 175

    $row = (new StatsQuery)->foods($user, bWindow('2026-03-01', '2026-03-07'))['by_density'][0];

    expect($row['density'])->toBe(175.0);
});

it('keeps at most ten foods per ranking and breaks ties on the name', function () {
    $user = User::factory()->create();
    foreach (range('A', 'L') as $letter) {
        bEat($user, '2026-03-02', "Aliment {$letter}", 100, 100);
    }

    $foods = (new StatsQuery)->foods($user, bWindow('2026-03-01', '2026-03-07'));

    expect($foods['by_kcal'])->toHaveCount(10)
        ->and($foods['by_kcal'][0]['name'])->toBe('Aliment A')
        ->and($foods['by_kcal'][9]['name'])->toBe('Aliment J');
});

it('returns empty rankings for an empty window and ignores other users', function () {
    $other = User::factory()->create();
    bEat($other, '2026-03-02', 'Secret', 100, 100);

    $foods = (new StatsQuery)->foods(User::factory()->create(), bWindow('2026-03-01', '2026-03-07'));

    expect($foods)->toBe(['by_kcal' => [], 'by_frequency' => [], 'by_density' => []]);
});

// --- meals ----------------------------------------------------------------------------------

it('breaks calories down by meal in day order', function () {
    $user = User::factory()->create();
    bEat($user, '2026-03-02', 'A', 100, 100, 'Déjeuner');   // 100
    bEat($user, '2026-03-02', 'B', 300, 100, 'Dîner');      // 300
    bEat($user, '2026-03-03', 'C', 200, 100, 'Déjeuner');   // 200
    bEat($user, '2026-03-03', 'D', 1000, 100);              // 1000, no label

    $meals = (new StatsQuery)->meals($user, bWindow('2026-03-01', '2026-03-07'), 2);

    expect($meals['labels'])->toBe([
        ['meal' => 'dejeuner', 'label' => 'Déjeuner', 'total_kcal' => 300.0, 'entries' => 2, 'days' => 2, 'avg_per_tracked_day' => 150.0],
        ['meal' => 'diner', 'label' => 'Dîner', 'total_kcal' => 300.0, 'entries' => 1, 'days' => 1, 'avg_per_tracked_day' => 150.0],
        ['meal' => 'autre', 'label' => 'Autre', 'total_kcal' => 1000.0, 'entries' => 1, 'days' => 1, 'avg_per_tracked_day' => 500.0],
    ])->and($meals['days'])->toBe([
        ['date' => '2026-03-02', 'meal' => 'dejeuner', 'label' => 'Déjeuner', 'kcal' => 100.0],
        ['date' => '2026-03-02', 'meal' => 'diner', 'label' => 'Dîner', 'kcal' => 300.0],
        ['date' => '2026-03-03', 'meal' => 'dejeuner', 'label' => 'Déjeuner', 'kcal' => 200.0],
        ['date' => '2026-03-03', 'meal' => 'autre', 'label' => 'Autre', 'kcal' => 1000.0],
    ]);
});

it('has a null average when there are no tracked days', function () {
    $meals = (new StatsQuery)->meals(User::factory()->create(), bWindow('2026-03-01', '2026-03-07'), 0);

    expect($meals)->toBe(['labels' => [], 'days' => []]);
});

// --- months ---------------------------------------------------------------------------------

it('totals calories by month across a year boundary, partial months included', function () {
    $user = User::factory()->create();
    bEat($user, '2025-12-30', 'A', 100, 100);  // 100
    bEat($user, '2025-12-31', 'B', 200, 100);  // 200
    bEat($user, '2026-01-01', 'C', 100, 100);  // 100
    bEat($user, '2026-01-01', 'D', 100, 100);  // 100 -> same day, 200 total
    bEat($user, '2026-01-15', 'E', 400, 100);  // 400
    bEat($user, '2026-02-10', 'F', 100, 100);  // outside the window

    $months = (new StatsQuery)->months($user, bWindow('2025-12-15', '2026-01-31'));

    expect($months)->toBe([
        ['month' => '2025-12', 'total_kcal' => 300.0, 'tracked_days' => 2, 'avg_per_tracked_day' => 150.0],
        ['month' => '2026-01', 'total_kcal' => 600.0, 'tracked_days' => 2, 'avg_per_tracked_day' => 300.0],
    ]);
});

it('returns no month for an empty window', function () {
    expect((new StatsQuery)->months(User::factory()->create(), bWindow('2026-03-01', '2026-03-07')))->toBe([]);
});

it('sums the extended nutrients over the period and flags partial coverage', function () {
    $user = User::factory()->create();
    bEat($user, '2026-03-02', 'A', 200, 100, null, ['salt_per_100g' => 1.5]);   // 3 g
    bEat($user, '2026-03-03', 'B', 100, 100);                                  // no salt

    $macros = (new StatsQuery)->macros($user, bWindow('2026-03-01', '2026-03-07'));

    expect($macros['salt']['total'])->toBe(3.0)
        ->and($macros['salt']['partial'])->toBeTrue()
        ->and($macros['salt']['days_with_macro'])->toBe(1)
        ->and($macros['fiber']['total'])->toBeNull();
});
