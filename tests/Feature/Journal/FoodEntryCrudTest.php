<?php

use App\Enums\Meal;
use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;

function entryPayload(array $overrides = []): array
{
    return array_merge([
        'date' => '2026-03-01',
        'name' => 'Pâtes',
        'quantity_g' => 150,
        'kcal_per_100g' => 350,
        'meal' => 'dejeuner',
    ], $overrides);
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('creates an entry for the authenticated user and redirects to its day', function () {
    $this->post(route('entries.store'), entryPayload(['meal' => 'gouter', 'eaten_at' => '12:30']))
        ->assertRedirect(route('journal.show', '2026-03-01'));

    $entry = FoodEntry::query()->sole();
    expect($entry->user_id)->toBe($this->user->id)
        ->and($entry->name)->toBe('Pâtes')
        ->and($entry->meal)->toBe(Meal::Gouter)
        ->and($entry->date->toDateString())->toBe('2026-03-01')
        ->and($entry->quantity_g)->toBe('150.00')
        ->and($entry->kcal_per_100g)->toBe('350.00');
});

it('stores empty macro fields as null, not zero', function () {
    $this->post(route('entries.store'), entryPayload([
        'protein_per_100g' => '',
        'carbs_per_100g' => '',
        'fat_per_100g' => '',
        'eaten_at' => '',
    ]))->assertSessionHasNoErrors();

    $entry = FoodEntry::query()->sole();
    expect($entry->protein_per_100g)->toBeNull()
        ->and($entry->carbs_per_100g)->toBeNull()
        ->and($entry->fat_per_100g)->toBeNull()
        ->and($entry->meal)->toBe(Meal::Dejeuner)
        ->and($entry->eaten_at)->toBeNull();
});

it('keeps a macro explicitly set to zero', function () {
    $this->post(route('entries.store'), entryPayload(['fat_per_100g' => 0]));

    expect(FoodEntry::query()->sole()->fat_per_100g)->toBe('0.00');
});

it('accepts values on the allowed boundaries', function (array $overrides) {
    $this->post(route('entries.store'), entryPayload($overrides))->assertSessionHasNoErrors();
})->with([
    'kcal 0' => [['kcal_per_100g' => 0]],
    'kcal 900' => [['kcal_per_100g' => 900]],
    'macro 100' => [['protein_per_100g' => 100]],
    'smallest quantity' => [['quantity_g' => 0.01]],
    'largest quantity' => [['quantity_g' => 99999]],
]);

it('rejects invalid input', function (array $overrides, string $field) {
    $this->post(route('entries.store'), entryPayload($overrides))->assertSessionHasErrors($field);

    expect(FoodEntry::query()->count())->toBe(0);
})->with([
    'missing name' => [['name' => ''], 'name'],
    'zero quantity' => [['quantity_g' => 0], 'quantity_g'],
    'negative quantity' => [['quantity_g' => -5], 'quantity_g'],
    'quantity too large' => [['quantity_g' => 100000], 'quantity_g'],
    'quantity with 3 decimals' => [['quantity_g' => 1.234], 'quantity_g'],
    'kcal above 900' => [['kcal_per_100g' => 901], 'kcal_per_100g'],
    'negative kcal' => [['kcal_per_100g' => -1], 'kcal_per_100g'],
    'missing kcal' => [['kcal_per_100g' => null], 'kcal_per_100g'],
    'macro above 100' => [['protein_per_100g' => 100.5], 'protein_per_100g'],
    'impossible date' => [['date' => '2026-02-30'], 'date'],
    'bad time' => [['eaten_at' => '25:00'], 'eaten_at'],
    'unknown meal' => [['meal' => 'brunch'], 'meal'],
    'missing meal' => [['meal' => ''], 'meal'],
]);

it('updates an entry', function () {
    $entry = FoodEntry::factory()->for($this->user)->create(['name' => 'Riz', 'quantity_g' => 100]);

    $this->put(route('entries.update', $entry), entryPayload(['name' => 'Riz basmati', 'quantity_g' => 200]))
        ->assertRedirect(route('journal.show', '2026-03-01'));

    expect($entry->fresh()->name)->toBe('Riz basmati')
        ->and($entry->fresh()->quantity_g)->toBe('200.00');
});

it('deletes an entry and redirects to its day', function () {
    $entry = FoodEntry::factory()->for($this->user)->create(['date' => '2026-03-05']);

    $this->delete(route('entries.destroy', $entry))
        ->assertRedirect(route('journal.show', '2026-03-05'));

    expect(FoodEntry::query()->count())->toBe(0);
});

it('hides other users entries on update and delete', function () {
    $bobEntry = FoodEntry::factory()->for(User::factory())->create(['name' => 'Secret']);

    $this->put(route('entries.update', $bobEntry), entryPayload())->assertNotFound();
    $this->delete(route('entries.destroy', $bobEntry))->assertNotFound();

    expect($bobEntry->fresh()->name)->toBe('Secret');
});

it('refuses to attach another users food to an entry', function () {
    $bobFood = Food::factory()->for(User::factory())->create();

    $this->post(route('entries.store'), entryPayload(['food_id' => $bobFood->id]))
        ->assertSessionHasErrors('food_id');

    expect(FoodEntry::query()->count())->toBe(0);
});

it('accepts the users own food', function () {
    $food = Food::factory()->for($this->user)->create();

    $this->post(route('entries.store'), entryPayload(['food_id' => $food->id]))
        ->assertSessionHasNoErrors();

    expect(FoodEntry::query()->sole()->food_id)->toBe($food->id);
});

it('detaches an entry from its catalogue food when food_id is sent empty', function () {
    $food = Food::factory()->for($this->user)->create();
    $entry = FoodEntry::factory()->for($this->user)->create(['food_id' => $food->id]);

    $this->put(route('entries.update', $entry), entryPayload(['name' => 'Autre', 'food_id' => '']))
        ->assertSessionHasNoErrors();

    expect($entry->fresh()->food_id)->toBeNull();
});
