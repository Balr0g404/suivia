<?php

use App\Models\FoodEntry;
use App\Models\TransitEvent;
use App\Models\User;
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
