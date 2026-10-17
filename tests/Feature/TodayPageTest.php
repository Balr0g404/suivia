<?php

use App\Models\FoodEntry;
use App\Models\TransitEvent;
use App\Models\User;
use App\Models\WeightEntry;
use App\Support\CalendarDay;

it('renders the today page with the budget, totals and transit summary of the day', function () {
    $user = User::factory()->create();
    $today = CalendarDay::today()->toDateString();

    FoodEntry::factory()->for($user)->create([
        'date' => $today, 'quantity_g' => 200, 'kcal_per_100g' => 150,
    ]);
    TransitEvent::factory()->for($user)->create([
        'type' => TransitEvent::TYPE_VOID, 'occurred_at' => now(),
    ]);

    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('dashboard')
            ->where('today', $today)
            ->where('budget.consumed', 300)
            ->where('totals.entries_count', 1)
            ->where('transit.voids', 1)
            ->where('transit.stools', 0));
});

it('shows empty values for a user without data', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('budget.consumed', 0)
            ->where('totals.entries_count', 0)
            ->where('transit.voids', 0));
});

it('does not leak another users data onto the today page', function () {
    $other = User::factory()->create();
    FoodEntry::factory()->for($other)->create([
        'date' => CalendarDay::today()->toDateString(), 'quantity_g' => 500, 'kcal_per_100g' => 200,
    ]);

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->where('budget.consumed', 0));
});

it('shows the latest weight, its change and the BMI on the today page', function () {
    $user = User::factory()->create(['height_cm' => 175]);
    WeightEntry::factory()->for($user)->create(['date' => CalendarDay::today()->subDays(7)->toDateString(), 'weight_kg' => 80.0]);
    WeightEntry::factory()->for($user)->create(['date' => CalendarDay::today()->subDays(2)->toDateString(), 'weight_kg' => 78.5]);

    $this->actingAs($user)->get(route('dashboard'))->assertInertia(fn ($page) => $page
        ->where('weight.weight_kg', 78.5)
        ->where('weight.days_ago', 2)
        ->where('weight.delta_kg', -1.5)
        ->where('bmi.value', 25.6)
        ->where('bmi.category', 'overweight'));
});

it('has no weight or BMI on the today page without a weighing', function () {
    $this->actingAs(User::factory()->create(['height_cm' => 175]))->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->where('weight', null)->where('bmi', null));
});

it('has a weight but no BMI on the today page without a height', function () {
    $user = User::factory()->create();
    WeightEntry::factory()->for($user)->create(['date' => CalendarDay::today()->toDateString(), 'weight_kg' => 70.0]);

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->where('weight.weight_kg', 70)->where('weight.delta_kg', null)->where('bmi', null));
});

it('does not show another users weight on the today page', function () {
    WeightEntry::factory()->for(User::factory()->create())->create(['date' => CalendarDay::today()->toDateString(), 'weight_kg' => 50.0]);

    $this->actingAs(User::factory()->create(['height_cm' => 170]))->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->where('weight', null));
});
