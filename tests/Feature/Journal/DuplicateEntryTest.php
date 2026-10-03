<?php

use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

afterEach(fn () => Carbon::setTestNow());

it('copies an entry to an explicit date', function () {
    $food = Food::factory()->for($this->user)->create();
    $entry = FoodEntry::factory()->for($this->user)->withMacros()->create([
        'date' => '2026-03-01',
        'eaten_at' => '12:30',
        'label' => 'déjeuner',
        'name' => 'Lentilles',
        'quantity_g' => 180,
        'kcal_per_100g' => 116,
        'food_id' => $food->id,
    ]);

    $this->post(route('entries.duplicate', $entry), ['date' => '2026-03-10'])
        ->assertRedirect(route('journal.show', '2026-03-10'));

    $copy = FoodEntry::query()->whereKeyNot($entry->id)->sole();
    expect($copy->date->toDateString())->toBe('2026-03-10')
        ->and($copy->name)->toBe('Lentilles')
        ->and($copy->label)->toBe('déjeuner')
        ->and($copy->quantity_g)->toBe('180.00')
        ->and($copy->kcal_per_100g)->toBe('116.00')
        ->and($copy->protein_per_100g)->toBe($entry->protein_per_100g)
        ->and($copy->food_id)->toBe($food->id)
        ->and($copy->user_id)->toBe($this->user->id)
        ->and($entry->fresh()->date->toDateString())->toBe('2026-03-01');
});

it('copies to today in Paris time, not UTC', function () {
    // 00:30 on 2 March in Paris is still 1 March in UTC.
    Carbon::setTestNow(Carbon::create(2026, 3, 2, 0, 30, 0, 'Europe/Paris'));
    $entry = FoodEntry::factory()->for($this->user)->create(['date' => '2026-02-20']);

    $this->post(route('entries.duplicate', $entry))
        ->assertRedirect(route('journal.show', '2026-03-02'));

    expect(FoodEntry::query()->whereKeyNot($entry->id)->sole()->date->toDateString())->toBe('2026-03-02');
});

it('rejects an invalid target date', function () {
    $entry = FoodEntry::factory()->for($this->user)->create();

    $this->post(route('entries.duplicate', $entry), ['date' => '2026-02-30'])
        ->assertSessionHasErrors('date');

    expect(FoodEntry::query()->count())->toBe(1);
});

it('cannot duplicate another users entry', function () {
    $bobEntry = FoodEntry::factory()->for(User::factory())->create();

    $this->post(route('entries.duplicate', $bobEntry))->assertNotFound();

    expect(FoodEntry::query()->withoutGlobalScopes()->count())->toBe(1);
});
