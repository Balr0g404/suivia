<?php

use App\Models\CalorieBudget;
use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;
use App\Services\DayJournal;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->journal = app(DayJournal::class);
    $this->day = Carbon::parse('2026-03-10');
});

function dayEntry(User $user, array $attributes = []): FoodEntry
{
    return FoodEntry::factory()->for($user)->create(array_merge([
        'date' => '2026-03-10',
        'quantity_g' => 100,
        'kcal_per_100g' => 100,
    ], $attributes));
}

it('renders an empty day without a budget', function () {
    $result = $this->journal->forDate($this->user, $this->day);

    expect($result['groups'])->toBe([])
        ->and($result['totals']['kcal'])->toBe(0.0)
        ->and($result['totals']['entries_count'])->toBe(0)
        ->and($result['totals']['protein'])->toBe(['total' => null, 'counted' => 0, 'partial' => false])
        ->and($result['budget']['status'])->toBe('none');
});

it('sums the per-entry kcal and serialises entries', function () {
    dayEntry($this->user, ['name' => 'Pâtes', 'quantity_g' => 150, 'kcal_per_100g' => 350, 'eaten_at' => '12:30']);
    dayEntry($this->user, ['name' => 'Pomme', 'quantity_g' => 120, 'kcal_per_100g' => 52]);

    $result = $this->journal->forDate($this->user, $this->day);
    $first = $result['groups'][0]['entries'][0];

    expect($result['totals']['kcal'])->toBe(587.4)
        ->and($result['totals']['entries_count'])->toBe(2)
        ->and($first)->toMatchArray([
            'name' => 'Pâtes', 'eaten_at' => '12:30', 'quantity_g' => 150.0,
            'kcal_per_100g' => 350.0, 'kcal' => 525.0, 'protein' => null,
        ]);
});

it('flags macro totals that only cover some entries', function () {
    dayEntry($this->user, ['protein_per_100g' => 10, 'quantity_g' => 200]);
    dayEntry($this->user, ['protein_per_100g' => 0, 'quantity_g' => 100]);
    dayEntry($this->user, ['protein_per_100g' => null]);

    $protein = $this->journal->forDate($this->user, $this->day)['totals']['protein'];

    expect($protein)->toBe(['total' => 20.0, 'counted' => 2, 'partial' => true]);
});

it('does not flag macros covering every entry', function () {
    dayEntry($this->user, ['carbs_per_100g' => 50]);

    expect($this->journal->forDate($this->user, $this->day)['totals']['carbs']['partial'])->toBeFalse();
});

it('groups by meal in day order and skips empty meals', function () {
    dayEntry($this->user, ['name' => 'A', 'meal' => 'dejeuner', 'eaten_at' => '12:00']);
    dayEntry($this->user, ['name' => 'B', 'meal' => 'autre', 'eaten_at' => '12:15']);
    dayEntry($this->user, ['name' => 'C', 'meal' => 'gouter', 'eaten_at' => '16:00']);
    dayEntry($this->user, ['name' => 'D', 'meal' => 'dejeuner', 'eaten_at' => '12:45']);

    $groups = $this->journal->forDate($this->user, $this->day)['groups'];

    expect(array_column($groups, 'meal'))->toBe(['dejeuner', 'gouter', 'autre'])
        ->and(array_column($groups, 'label'))->toBe(['Déjeuner', 'Goûter', 'Autre'])
        ->and(array_column($groups[0]['entries'], 'name'))->toBe(['A', 'D'])
        ->and(array_column($groups[2]['entries'], 'name'))->toBe(['B']);
});

it('lists entries of one meal chronologically with untimed ones last', function () {
    dayEntry($this->user, ['name' => 'late', 'eaten_at' => '20:00']);
    dayEntry($this->user, ['name' => 'untimed']);
    dayEntry($this->user, ['name' => 'early', 'eaten_at' => '08:00']);

    $names = array_column($this->journal->forDate($this->user, $this->day)['groups'][0]['entries'], 'name');

    expect($names)->toBe(['early', 'late', 'untimed']);
});

it('only includes that day and that users entries', function () {
    dayEntry($this->user, ['name' => 'mine']);
    dayEntry($this->user, ['name' => 'other day', 'date' => '2026-03-11']);
    dayEntry(User::factory()->create(), ['name' => 'not mine']);

    $result = $this->journal->forDate($this->user, $this->day);

    expect($result['totals']['entries_count'])->toBe(1)
        ->and($result['groups'][0]['entries'][0]['name'])->toBe('mine');
});

it('uses the budget in force on that day', function () {
    CalorieBudget::factory()->for($this->user)->create(['daily_kcal' => 2000, 'effective_from' => '2026-01-01']);
    CalorieBudget::factory()->for($this->user)->create(['daily_kcal' => 1800, 'effective_from' => '2026-03-01']);
    dayEntry($this->user, ['quantity_g' => 100, 'kcal_per_100g' => 1700]);

    $before = $this->journal->forDate($this->user, Carbon::parse('2026-02-10'));
    $after = $this->journal->forDate($this->user, $this->day);

    expect($before['budget']['kcal'])->toBe(2000)
        ->and($after['budget'])->toMatchArray(['kcal' => 1800, 'consumed' => 1700.0, 'remaining' => 100.0, 'status' => 'near']);
});

it('totals the extended nutrients and flags partial totals', function () {
    dayEntry($this->user, ['name' => 'A', 'salt_per_100g' => 1.2, 'fiber_per_100g' => null]);
    dayEntry($this->user, ['name' => 'B', 'salt_per_100g' => null, 'fiber_per_100g' => null]);

    $totals = $this->journal->forDate($this->user, $this->day)['totals'];

    expect($totals['salt'])->toBe(['total' => 1.2, 'counted' => 1, 'partial' => true])
        ->and($totals['fiber'])->toBe(['total' => null, 'counted' => 0, 'partial' => false])
        ->and(array_keys($totals))->toContain('sugars', 'saturated_fat');
});

it('exposes the brand of the linked food and null for entries without one', function () {
    $food = Food::factory()->for($this->user)->create(['brand' => 'Ferrero']);
    dayEntry($this->user, ['name' => 'Linked', 'food_id' => $food->id, 'eaten_at' => '08:00']);
    dayEntry($this->user, ['name' => 'Loose', 'food_id' => null, 'eaten_at' => '09:00']);

    $entries = $this->journal->forDate($this->user, $this->day)['groups'][0]['entries'];

    expect(array_column($entries, 'brand'))->toBe(['Ferrero', null]);
});
