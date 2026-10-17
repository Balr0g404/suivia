<?php

use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;
use App\Services\DayJournal;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
    $this->legacy = FoodEntry::factory()->for($this->user)->create([
        'date' => '2026-03-01', 'food_id' => null, 'name' => 'Pâtes importées',
        'quantity_g' => 100, 'kcal_per_100g' => 350, 'meal' => 'dejeuner',
    ]);
});

it('keeps showing an entry that has no catalogue food', function () {
    $entries = app(DayJournal::class)->forDate($this->user, Carbon::parse('2026-03-01'))['groups'][0]['entries'];

    expect($entries)->toHaveCount(1)->and($entries[0]['food_id'])->toBeNull()->and($entries[0]['kcal'])->toBe(350.0);
});

it('edits quantity, meal and time of a legacy entry and keeps its original values', function () {
    $this->put(route('entries.update', $this->legacy), [
        'date' => '2026-03-01', 'quantity_g' => 250, 'meal' => 'diner', 'eaten_at' => '20:00',
    ])->assertSessionHasNoErrors();

    $this->legacy->refresh();
    expect($this->legacy->quantity_g)->toBe('250.00')
        ->and($this->legacy->food_id)->toBeNull()
        ->and($this->legacy->name)->toBe('Pâtes importées')
        ->and($this->legacy->kcal_per_100g)->toBe('350.00');
});

it('attaches a legacy entry to one of my foods', function () {
    $food = Food::factory()->for($this->user)->create(['name' => 'Pâtes', 'kcal_per_100g' => 360]);

    $this->put(route('entries.update', $this->legacy), [
        'date' => '2026-03-01', 'quantity_g' => 100, 'meal' => 'dejeuner', 'food_id' => $food->id,
    ])->assertSessionHasNoErrors();

    expect($this->legacy->fresh()->food_id)->toBe($food->id)->and($this->legacy->fresh()->kcal_per_100g)->toBe('360.00');
});

it('duplicates a legacy entry with its meal and values', function () {
    $this->post(route('entries.duplicate', $this->legacy), ['date' => '2026-03-02'])->assertSessionHasNoErrors();

    $copy = FoodEntry::query()->whereKeyNot($this->legacy->id)->sole();
    expect($copy->meal->value)->toBe('dejeuner')->and($copy->kcal_per_100g)->toBe('350.00')->and($copy->food_id)->toBeNull();
});
