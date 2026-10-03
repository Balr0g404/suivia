<?php

use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;
use App\Models\WeightEntry;

it('only returns the authenticated users rows', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    FoodEntry::factory()->for($alice)->count(2)->create();
    FoodEntry::factory()->for($bob)->count(3)->create();

    $this->actingAs($alice);

    expect(FoodEntry::query()->count())->toBe(2)
        ->and(FoodEntry::query()->pluck('user_id')->unique()->all())->toBe([$alice->id]);
});

it('cannot find another users row by id', function () {
    $alice = User::factory()->create();
    $bobFood = Food::factory()->for(User::factory())->create();

    $this->actingAs($alice);

    expect(Food::query()->find($bobFood->id))->toBeNull();
});

it('fills user_id from the authenticated user on creation', function () {
    $alice = User::factory()->create();
    $this->actingAs($alice);

    $entry = WeightEntry::query()->create(['date' => '2026-03-01', 'weight_kg' => 80.5]);

    expect($entry->user_id)->toBe($alice->id);
});

it('keeps an explicit user_id on creation', function () {
    $alice = User::factory()->create();
    $bob = User::factory()->create();
    $this->actingAs($alice);

    $entry = new WeightEntry(['date' => '2026-03-01', 'weight_kg' => 80.5]);
    $entry->user_id = $bob->id;
    $entry->saveQuietly();

    expect($entry->user_id)->toBe($bob->id);
});

it('does not filter when nobody is authenticated', function () {
    FoodEntry::factory()->for(User::factory())->count(2)->create();
    FoodEntry::factory()->for(User::factory())->count(1)->create();

    expect(FoodEntry::query()->count())->toBe(3);
});
