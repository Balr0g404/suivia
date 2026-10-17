<?php

use App\Enums\Meal;
use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;
use Illuminate\Support\Carbon;

function entryPayload(array $overrides = []): array
{
    return array_merge([
        'date' => '2026-03-01',
        'quantity_g' => 150,
        'meal' => 'dejeuner',
    ], $overrides);
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
    $this->food = Food::factory()->for($this->user)->create([
        'name' => 'Pâtes', 'kcal_per_100g' => 350, 'protein_per_100g' => 12, 'salt_per_100g' => 0.02,
    ]);
});

it('creates an entry from a food, copying its name and nutrients', function () {
    $this->post(route('entries.store'), entryPayload(['food_id' => $this->food->id, 'meal' => 'gouter', 'eaten_at' => '16:30']))
        ->assertRedirect(route('journal.show', '2026-03-01'));

    $entry = FoodEntry::query()->sole();
    expect($entry->user_id)->toBe($this->user->id)
        ->and($entry->food_id)->toBe($this->food->id)
        ->and($entry->name)->toBe('Pâtes')
        ->and($entry->meal)->toBe(Meal::Gouter)
        ->and($entry->quantity_g)->toBe('150.00')
        ->and($entry->kcal_per_100g)->toBe('350.00')
        ->and($entry->protein_per_100g)->toBe('12.00')
        ->and($entry->salt_per_100g)->toBe('0.02')
        ->and($entry->carbs_per_100g)->toBeNull();
});

it('requires a food', function () {
    $this->post(route('entries.store'), entryPayload())->assertSessionHasErrors('food_id');

    expect(FoodEntry::query()->count())->toBe(0);
});

it('refuses another users food', function () {
    $bobFood = Food::factory()->for(User::factory())->create();

    $this->post(route('entries.store'), entryPayload(['food_id' => $bobFood->id]))->assertSessionHasErrors('food_id');

    expect(FoodEntry::query()->count())->toBe(0);
});

it('ignores nutrient values sent with the entry', function () {
    $this->post(route('entries.store'), entryPayload([
        'food_id' => $this->food->id, 'name' => 'Hack', 'kcal_per_100g' => 1, 'protein_per_100g' => 99,
    ]))->assertSessionHasNoErrors();

    $entry = FoodEntry::query()->sole();
    expect($entry->name)->toBe('Pâtes')->and($entry->kcal_per_100g)->toBe('350.00')->and($entry->protein_per_100g)->toBe('12.00');
});

it('stores an empty time as null', function () {
    $this->post(route('entries.store'), entryPayload(['food_id' => $this->food->id, 'eaten_at' => '']))
        ->assertSessionHasNoErrors();

    expect(FoodEntry::query()->sole()->eaten_at)->toBeNull();
});

it('marks the food as used', function () {
    Carbon::setTestNow('2026-03-01 10:00:00');
    $this->food->update(['last_used_at' => '2026-01-01 08:00:00']);

    $this->post(route('entries.store'), entryPayload(['food_id' => $this->food->id]));

    expect($this->food->fresh()->last_used_at?->toDateTimeString())->toBe('2026-03-01 10:00:00');
    Carbon::setTestNow();
});

it('accepts quantities on the allowed boundaries', function (float $quantity) {
    $this->post(route('entries.store'), entryPayload(['food_id' => $this->food->id, 'quantity_g' => $quantity]))
        ->assertSessionHasNoErrors();
})->with([[0.01], [99999]]);

it('rejects invalid input', function (array $overrides, string $field) {
    $this->post(route('entries.store'), entryPayload(['food_id' => $this->food->id, ...$overrides]))
        ->assertSessionHasErrors($field);

    expect(FoodEntry::query()->count())->toBe(0);
})->with([
    'zero quantity' => [['quantity_g' => 0], 'quantity_g'],
    'negative quantity' => [['quantity_g' => -5], 'quantity_g'],
    'quantity too large' => [['quantity_g' => 100000], 'quantity_g'],
    'quantity with 3 decimals' => [['quantity_g' => 1.234], 'quantity_g'],
    'impossible date' => [['date' => '2026-02-30'], 'date'],
    'bad time' => [['eaten_at' => '25:00'], 'eaten_at'],
    'unknown meal' => [['meal' => 'brunch'], 'meal'],
    'missing meal' => [['meal' => ''], 'meal'],
]);

it('updates quantity, meal and time without touching the nutrients', function () {
    $entry = FoodEntry::factory()->for($this->user)->create([
        'food_id' => $this->food->id, 'name' => 'Pâtes', 'kcal_per_100g' => 340, 'quantity_g' => 100, 'meal' => 'autre',
    ]);

    $this->put(route('entries.update', $entry), entryPayload(['quantity_g' => 200, 'meal' => 'diner', 'eaten_at' => '19:45']))
        ->assertRedirect(route('journal.show', '2026-03-01'));

    $entry->refresh();
    expect($entry->quantity_g)->toBe('200.00')
        ->and($entry->meal)->toBe(Meal::Diner)
        ->and($entry->eaten_at)->toBe('19:45:00')
        ->and($entry->kcal_per_100g)->toBe('340.00');
});

it('attaches a food to an entry and replaces its nutrients', function () {
    $entry = FoodEntry::factory()->for($this->user)->create(['food_id' => null, 'name' => 'Vieux', 'kcal_per_100g' => 10]);

    $this->put(route('entries.update', $entry), entryPayload(['food_id' => $this->food->id]))->assertSessionHasNoErrors();

    $entry->refresh();
    expect($entry->food_id)->toBe($this->food->id)
        ->and($entry->name)->toBe('Pâtes')
        ->and($entry->kcal_per_100g)->toBe('350.00');
});

it('deletes an entry and redirects to its day', function () {
    $entry = FoodEntry::factory()->for($this->user)->create(['date' => '2026-03-05']);

    $this->delete(route('entries.destroy', $entry))->assertRedirect(route('journal.show', '2026-03-05'));

    expect(FoodEntry::query()->count())->toBe(0);
});

it('hides other users entries on update and delete', function () {
    $bobEntry = FoodEntry::factory()->for(User::factory())->create(['name' => 'Secret']);

    $this->put(route('entries.update', $bobEntry), entryPayload())->assertNotFound();
    $this->delete(route('entries.destroy', $bobEntry))->assertNotFound();

    expect($bobEntry->fresh()->name)->toBe('Secret');
});

it('does not change past entries when the food changes', function () {
    $this->post(route('entries.store'), entryPayload(['food_id' => $this->food->id]));

    $this->food->update(['kcal_per_100g' => 500]);

    expect(FoodEntry::query()->sole()->kcal_per_100g)->toBe('350.00');
});
