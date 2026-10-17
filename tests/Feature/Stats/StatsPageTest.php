<?php

use App\Models\CalorieBudget;
use App\Models\FoodEntry;
use App\Models\User;
use App\Support\CalendarDay;

it('renders the statistics page with the thirty day window by default', function () {
    $user = User::factory()->create();
    $today = CalendarDay::today();
    CalorieBudget::factory()->for($user)->create(['daily_kcal' => 2000, 'effective_from' => $today->subDays(60)->toDateString()]);
    FoodEntry::factory()->for($user)->create([
        'date' => $today->toDateString(), 'name' => 'Pomme', 'quantity_g' => 200, 'kcal_per_100g' => 50, 'label' => 'Déjeuner', 'meal' => 'dejeuner',
    ]);

    $this->actingAs($user)
        ->get(route('stats.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('stats/index')
            ->where('period.key', '30')
            ->where('period.days', 30)
            ->where('period.to', $today->toDateString())
            ->where('summary.window_days', 30)
            ->where('summary.tracked_days', 1)
            ->where('summary.untracked_days', 29)
            ->where('summary.avg_kcal', 100)
            ->where('summary.cumulative_gap', 1900)
            ->has('series', 30)
            ->where('series.29.kcal', 100)
            ->where('series.29.budget', 2000)
            ->where('macros.entries_count', 1)
            ->where('foods.by_kcal.0.name', 'Pomme')
            ->where('meals.labels.0.label', 'Déjeuner')
            ->where('months.0.tracked_days', 1));
});

it('honours the requested period', function (string $period, int $days) {
    $this->actingAs(User::factory()->create())
        ->get(route('stats.index', ['period' => $period]))
        ->assertInertia(fn ($page) => $page->where('period.key', $period)->where('period.days', $days)->has('series', $days));
})->with([['7', 7], ['90', 90]]);

it('honours a custom window', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('stats.index', ['period' => 'custom', 'from' => '2026-03-01', 'to' => '2026-03-10']))
        ->assertInertia(fn ($page) => $page
            ->where('period.key', 'custom')->where('period.from', '2026-03-01')->where('period.to', '2026-03-10')
            ->where('period.days', 10)->has('series', 10));
});

it('shows empty figures for a user without any entry', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('stats.index'))
        ->assertInertia(fn ($page) => $page
            ->where('summary.tracked_days', 0)
            ->where('summary.avg_kcal', null)
            ->where('summary.min', null)
            ->where('macros.protein.avg_per_day', null)
            ->where('foods.by_kcal', [])
            ->where('meals.labels', [])
            ->where('months', []));
});

it('rejects an invalid custom window with field errors', function () {
    $this->actingAs(User::factory()->create())
        ->from(route('stats.index'))
        ->get(route('stats.index', ['period' => 'custom', 'from' => '2026-03-10']))
        ->assertSessionHasErrors('to');
});

it('does not leak another users data', function () {
    $other = User::factory()->create();
    FoodEntry::factory()->for($other)->create(['date' => CalendarDay::today()->toDateString(), 'quantity_g' => 500, 'kcal_per_100g' => 200]);
    CalorieBudget::factory()->for($other)->create(['daily_kcal' => 1000, 'effective_from' => '2020-01-01']);

    $this->actingAs(User::factory()->create())
        ->get(route('stats.index'))
        ->assertInertia(fn ($page) => $page
            ->where('summary.tracked_days', 0)
            ->where('series.29.budget', null)
            ->where('foods.by_kcal', []));
});

it('redirects guests and blocks unverified users', function () {
    $this->get(route('stats.index'))->assertRedirect(route('login'));
    $this->actingAs(User::factory()->unverified()->create())
        ->get(route('stats.index'))->assertRedirect(route('verification.notice'));
});
