<?php

use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;
use Illuminate\Support\Carbon;

function catalogueEntry(array $overrides = []): array
{
    return array_merge([
        'date' => '2026-03-01',
        'name' => 'Yaourt grec',
        'quantity_g' => 125,
        'kcal_per_100g' => 97,
        'protein_per_100g' => 9,
        'meal' => 'dejeuner',
    ], $overrides);
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
    Carbon::setTestNow('2026-03-01 10:00:00');
});

afterEach(fn () => Carbon::setTestNow());

it('saves a manual entry to the catalogue in one click and links it', function () {
    $this->post(route('entries.store'), catalogueEntry(['save_to_catalog' => 1]))
        ->assertSessionHasNoErrors();

    $food = Food::query()->sole();
    expect($food->name)->toBe('Yaourt grec')
        ->and($food->kcal_per_100g)->toBe('97.00')
        ->and($food->protein_per_100g)->toBe('9.00')
        ->and($food->carbs_per_100g)->toBeNull()
        ->and($food->last_used_at?->toDateTimeString())->toBe('2026-03-01 10:00:00')
        ->and(FoodEntry::query()->sole()->food_id)->toBe($food->id);
});

it('updates the same-named catalogue food instead of duplicating it', function () {
    $existing = Food::factory()->for($this->user)->create(['name' => 'Yaourt grec', 'kcal_per_100g' => 120]);

    $this->post(route('entries.store'), catalogueEntry(['save_to_catalog' => 1]));

    expect(Food::query()->count())->toBe(1)
        ->and($existing->fresh()->kcal_per_100g)->toBe('97.00');
});

it('does not save to the catalogue unless asked', function () {
    $this->post(route('entries.store'), catalogueEntry());

    expect(Food::query()->count())->toBe(0)
        ->and(FoodEntry::query()->sole()->food_id)->toBeNull();
});

it('marks the catalogue food as used when an entry references it', function () {
    $food = Food::factory()->for($this->user)->create(['last_used_at' => '2026-01-01 08:00:00']);

    $this->post(route('entries.store'), catalogueEntry(['food_id' => $food->id]));

    expect($food->fresh()->last_used_at?->toDateTimeString())->toBe('2026-03-01 10:00:00');
});

it('ignores save_to_catalog when a food is already selected', function () {
    $food = Food::factory()->for($this->user)->create(['name' => 'Autre', 'kcal_per_100g' => 50]);

    $this->post(route('entries.store'), catalogueEntry(['food_id' => $food->id, 'save_to_catalog' => 1]));

    expect(Food::query()->count())->toBe(1)
        ->and($food->fresh()->kcal_per_100g)->toBe('50.00');
});

it('does not change past entries when the catalogue food changes', function () {
    $this->post(route('entries.store'), catalogueEntry(['save_to_catalog' => 1]));
    $entry = FoodEntry::query()->sole();

    Food::query()->sole()->update(['kcal_per_100g' => 500]);

    expect($entry->fresh()->kcal_per_100g)->toBe('97.00');
});

it('also saves to the catalogue when editing an entry', function () {
    $entry = FoodEntry::factory()->for($this->user)->create();

    $this->put(route('entries.update', $entry), catalogueEntry(['save_to_catalog' => 1]));

    expect(Food::query()->sole()->name)->toBe('Yaourt grec')
        ->and($entry->fresh()->food_id)->toBe(Food::query()->sole()->id);
});
