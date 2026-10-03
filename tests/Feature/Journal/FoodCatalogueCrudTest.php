<?php

use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

function foodPayload(array $overrides = []): array
{
    return array_merge(['name' => 'Banane', 'kcal_per_100g' => 89], $overrides);
}

it('creates, updates and deletes a food', function () {
    $this->post(route('foods.store'), foodPayload(['carbs_per_100g' => 23, 'protein_per_100g' => '']))
        ->assertRedirect(route('foods.index'));

    $food = Food::query()->sole();
    expect($food->user_id)->toBe($this->user->id)
        ->and($food->carbs_per_100g)->toBe('23.00')
        ->and($food->protein_per_100g)->toBeNull();

    $this->put(route('foods.update', $food), foodPayload(['name' => 'Banane mûre', 'kcal_per_100g' => 95]))
        ->assertRedirect(route('foods.index'));
    expect($food->fresh()->name)->toBe('Banane mûre')->and($food->fresh()->kcal_per_100g)->toBe('95.00');

    $this->delete(route('foods.destroy', $food))->assertRedirect(route('foods.index'));
    expect(Food::query()->count())->toBe(0);
});

it('rejects out-of-range values', function (array $overrides, string $field) {
    $this->post(route('foods.store'), foodPayload($overrides))->assertSessionHasErrors($field);
})->with([
    'missing name' => [['name' => ''], 'name'],
    'kcal above 900' => [['kcal_per_100g' => 901], 'kcal_per_100g'],
    'negative kcal' => [['kcal_per_100g' => -1], 'kcal_per_100g'],
    'macro above 100' => [['fat_per_100g' => 101], 'fat_per_100g'],
]);

it('accepts 0 kcal per 100 g', function () {
    $this->post(route('foods.store'), foodPayload(['name' => 'Eau', 'kcal_per_100g' => 0]))
        ->assertSessionHasNoErrors();
});

it('keeps past entries untouched when a food is edited or deleted', function () {
    $food = Food::factory()->for($this->user)->create(['kcal_per_100g' => 89]);
    $entry = FoodEntry::factory()->for($this->user)->create(['food_id' => $food->id, 'kcal_per_100g' => 89]);

    $this->put(route('foods.update', $food), foodPayload(['kcal_per_100g' => 500]));
    expect($entry->fresh()->kcal_per_100g)->toBe('89.00');

    $this->delete(route('foods.destroy', $food));
    expect($entry->fresh()->kcal_per_100g)->toBe('89.00')->and($entry->fresh()->food_id)->toBeNull();
});

it('hides other users foods on update and delete', function () {
    $bobFood = Food::factory()->for(User::factory())->create(['name' => 'Secret']);

    $this->put(route('foods.update', $bobFood), foodPayload())->assertNotFound();
    $this->delete(route('foods.destroy', $bobFood))->assertNotFound();
    expect($bobFood->fresh()->name)->toBe('Secret');
});

it('lists only the users foods and filters by name', function () {
    Food::factory()->for($this->user)->create(['name' => 'Banane']);
    Food::factory()->for($this->user)->create(['name' => 'Pomme']);
    Food::factory()->for(User::factory())->create(['name' => 'Banane de Bob']);

    $this->get(route('foods.index', ['q' => 'ban']))
        ->assertInertia(fn ($page) => $page
            ->component('foods/index')
            ->where('q', 'ban')
            ->has('foods', 1)
            ->where('foods.0.name', 'Banane'));

    $this->get(route('foods.index'))->assertInertia(fn ($page) => $page->has('foods', 2));
});

it('searches by name, most recently used first, limited to 8', function () {
    Food::factory()->for($this->user)->create(['name' => 'Pain complet', 'last_used_at' => '2026-01-01 10:00:00']);
    Food::factory()->for($this->user)->create(['name' => 'Pain de mie', 'last_used_at' => '2026-02-01 10:00:00']);
    Food::factory()->for($this->user)->create(['name' => 'Pain brioché', 'last_used_at' => null]);
    Food::factory()->for($this->user)->create(['name' => 'Beurre']);
    Food::factory()->for(User::factory())->create(['name' => 'Pain de Bob']);

    $names = $this->getJson(route('foods.search', ['q' => 'pain']))->assertOk()->json('*.name');
    expect($names)->toBe(['Pain de mie', 'Pain complet', 'Pain brioché']);

    Food::factory()->for($this->user)->count(10)->create(['last_used_at' => '2026-03-01 10:00:00']);
    expect($this->getJson(route('foods.search'))->json())->toHaveCount(8);
});

it('treats wildcard characters in the search literally', function () {
    Food::factory()->for($this->user)->create(['name' => 'Jus 100% pur']);
    Food::factory()->for($this->user)->create(['name' => 'Banane']);
    Food::factory()->for($this->user)->create(['name' => 'snack_bar']);
    Food::factory()->for($this->user)->create(['name' => 'snackXbar']);

    expect($this->getJson(route('foods.search', ['q' => '%']))->json('*.name'))->toBe(['Jus 100% pur'])
        ->and($this->getJson(route('foods.search', ['q' => 'snack_bar']))->json('*.name'))->toBe(['snack_bar']);
});

it('returns numeric values in search results', function () {
    Food::factory()->for($this->user)->create(['name' => 'Riz', 'kcal_per_100g' => 130, 'protein_per_100g' => 2.7]);

    expect($this->getJson(route('foods.search', ['q' => 'riz']))->json('0'))->toMatchArray([
        'name' => 'Riz', 'kcal_per_100g' => 130.0, 'protein_per_100g' => 2.7, 'carbs_per_100g' => null,
    ]);
});
