<?php

use App\Models\CalorieBudget;
use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;
use App\Models\WeightEntry;
use App\Models\WeightGoal;
use Illuminate\Database\QueryException;

it('stores a complete food entry with nullable macros', function () {
    $user = User::factory()->create();

    $entry = FoodEntry::factory()->for($user)->create([
        'quantity_g' => 150,
        'kcal_per_100g' => 250,
        'protein_per_100g' => null,
    ]);

    expect($entry->fresh()->protein_per_100g)->toBeNull()
        ->and($user->foodEntries()->count())->toBe(1);
});

it('rejects two budgets with the same effective date for a user', function () {
    $user = User::factory()->create();
    CalorieBudget::factory()->for($user)->create(['effective_from' => '2026-01-01']);

    CalorieBudget::factory()->for($user)->create(['effective_from' => '2026-01-01']);
})->throws(QueryException::class);

it('rejects two weight entries on the same day for a user', function () {
    $user = User::factory()->create();
    WeightEntry::factory()->for($user)->create(['date' => '2026-03-01']);

    WeightEntry::factory()->for($user)->create(['date' => '2026-03-01']);
})->throws(QueryException::class);

it('allows only one active weight goal per user', function () {
    $user = User::factory()->create();
    WeightGoal::factory()->for($user)->create(['is_active' => true]);

    WeightGoal::factory()->for($user)->create(['is_active' => true]);
})->throws(QueryException::class);

it('allows several inactive weight goals alongside one active goal', function () {
    $user = User::factory()->create();
    WeightGoal::factory()->for($user)->count(2)->create(['is_active' => false]);
    WeightGoal::factory()->for($user)->create(['is_active' => true]);

    expect($user->weightGoals()->count())->toBe(3);
});

it('lets two different users have an active goal each', function () {
    WeightGoal::factory()->for(User::factory())->create(['is_active' => true]);
    WeightGoal::factory()->for(User::factory())->create(['is_active' => true]);

    expect(WeightGoal::query()->count())->toBe(2);
});

it('removes every owned row when the user is deleted', function () {
    $user = User::factory()->create();
    CalorieBudget::factory()->for($user)->create();
    $food = Food::factory()->for($user)->create();
    FoodEntry::factory()->for($user)->create(['food_id' => $food->id]);
    WeightEntry::factory()->for($user)->create();
    WeightGoal::factory()->for($user)->create();

    $user->delete();

    expect(CalorieBudget::query()->count())->toBe(0)
        ->and(Food::query()->count())->toBe(0)
        ->and(FoodEntry::query()->count())->toBe(0)
        ->and(WeightEntry::query()->count())->toBe(0)
        ->and(WeightGoal::query()->count())->toBe(0);
});

it('keeps a food entry when its catalogue food is deleted', function () {
    $user = User::factory()->create();
    $food = Food::factory()->for($user)->create();
    $entry = FoodEntry::factory()->for($user)->create(['food_id' => $food->id]);

    $food->delete();

    expect($entry->fresh())->not->toBeNull()
        ->and($entry->fresh()->food_id)->toBeNull();
});

it('stores brand, barcode, source and the extended nutrients on foods and entries', function () {
    $user = User::factory()->create();
    $food = Food::factory()->for($user)->create([
        'brand' => 'Ferrero', 'barcode' => '3017620422003', 'source' => 'scan',
        'sugars_per_100g' => 56.3, 'saturated_fat_per_100g' => 10.6, 'fiber_per_100g' => 3.4, 'salt_per_100g' => 0.11,
    ]);
    $entry = FoodEntry::factory()->for($user)->create(['salt_per_100g' => 1.2, 'fiber_per_100g' => 2]);

    expect($food->fresh()->brand)->toBe('Ferrero')
        ->and($food->fresh()->barcode)->toBe('3017620422003')
        ->and($food->fresh()->source)->toBe('scan')
        ->and($food->fresh()->salt_per_100g)->toBe('0.11')
        ->and($entry->fresh()->salt_per_100g)->toBe('1.20');
});

it('defaults the food source to manual', function () {
    expect(Food::factory()->create()->fresh()->source)->toBe('manual');
});

it('allows the same barcode for two users but not twice for one user', function () {
    Food::factory()->for(User::factory())->create(['barcode' => '3017620422003']);
    Food::factory()->for(User::factory())->create(['barcode' => '3017620422003']);

    $user = User::factory()->create();
    Food::factory()->for($user)->create(['barcode' => '3017620422003']);

    expect(fn () => Food::factory()->for($user)->create(['barcode' => '3017620422003']))
        ->toThrow(QueryException::class);
});

it('lets one user keep several foods without a barcode', function () {
    $user = User::factory()->create();
    Food::factory()->for($user)->count(2)->create(['barcode' => null]);

    expect($user->foods()->count())->toBe(2);
});
