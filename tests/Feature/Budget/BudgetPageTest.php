<?php

use App\Models\CalorieBudget;
use App\Models\User;
use App\Support\CalendarDay;

function budgetOn(User $user, int $kcal, string $date): CalorieBudget
{
    return CalorieBudget::factory()->for($user)->create(['daily_kcal' => $kcal, 'effective_from' => $date]);
}

it('lists budgets newest first and marks the current and planned ones', function () {
    $user = User::factory()->create();
    $today = CalendarDay::today();
    budgetOn($user, 1800, $today->subDays(60)->toDateString());
    budgetOn($user, 2000, $today->subDays(10)->toDateString());
    budgetOn($user, 2200, $today->addDays(10)->toDateString());

    $this->actingAs($user)
        ->get(route('budget.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('budget/index')
            ->where('today', $today->toDateString())
            ->where('current_kcal', 2000)
            ->has('budgets', 3)
            ->where('budgets.0.daily_kcal', 2200)
            ->where('budgets.0.is_planned', true)
            ->where('budgets.0.is_current', false)
            ->where('budgets.1.daily_kcal', 2000)
            ->where('budgets.1.is_current', true)
            ->where('budgets.1.is_planned', false)
            ->where('budgets.2.daily_kcal', 1800)
            ->where('budgets.2.is_current', false)
            ->where('budgets.2.is_planned', false));
});

it('shows an empty state for a user without budget', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('budget.index'))
        ->assertInertia(fn ($page) => $page->where('current_kcal', null)->has('budgets', 0));
});

it('has no current budget when the only one is planned for later', function () {
    $user = User::factory()->create();
    budgetOn($user, 2000, CalendarDay::today()->addDays(5)->toDateString());

    $this->actingAs($user)
        ->get(route('budget.index'))
        ->assertInertia(fn ($page) => $page
            ->where('current_kcal', null)
            ->where('budgets.0.is_planned', true)
            ->where('budgets.0.is_current', false));
});

it('does not list another users budgets', function () {
    $user = User::factory()->create();
    budgetOn(User::factory()->create(), 1500, CalendarDay::today()->toDateString());

    $this->actingAs($user)
        ->get(route('budget.index'))
        ->assertInertia(fn ($page) => $page->has('budgets', 0)->where('current_kcal', null));
});

it('redirects guests to the login page', function () {
    $this->get(route('budget.index'))->assertRedirect(route('login'));
});

it('blocks unverified users', function () {
    $this->actingAs(User::factory()->unverified()->create())
        ->get(route('budget.index'))
        ->assertRedirect(route('verification.notice'));
});
