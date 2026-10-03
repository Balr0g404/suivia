<?php

use App\Models\CalorieBudget;
use App\Models\User;
use App\Services\BudgetResolver;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->user = User::factory()->create();
    CalorieBudget::factory()->for($this->user)->create(['daily_kcal' => 2000, 'effective_from' => '2026-01-01']);
    CalorieBudget::factory()->for($this->user)->create(['daily_kcal' => 1800, 'effective_from' => '2026-03-01']);
    CalorieBudget::factory()->for($this->user)->create(['daily_kcal' => 1600, 'effective_from' => '2026-06-15']);
    $this->resolver = new BudgetResolver;
});

it('returns the budget in force on a given day', function () {
    expect($this->resolver->forDate($this->user, '2026-02-10'))->toBe(2000)
        ->and($this->resolver->forDate($this->user, '2026-04-01'))->toBe(1800)
        ->and($this->resolver->forDate($this->user, '2026-12-31'))->toBe(1600);
});

it('applies a new budget starting on its effective day, not the day before', function () {
    expect($this->resolver->forDate($this->user, '2026-02-28'))->toBe(2000)
        ->and($this->resolver->forDate($this->user, '2026-03-01'))->toBe(1800);
});

it('returns null before the first budget', function () {
    expect($this->resolver->forDate($this->user, '2025-12-31'))->toBeNull();
});

it('returns null for a user without any budget', function () {
    $other = User::factory()->create();

    expect($this->resolver->forDate($other, '2026-04-01'))->toBeNull();
});

it('accepts a Carbon date', function () {
    expect($this->resolver->forDate($this->user, Carbon::parse('2026-04-01')))->toBe(1800);
});

it('ignores other users budgets', function () {
    $other = User::factory()->create();
    CalorieBudget::factory()->for($other)->create(['daily_kcal' => 999, 'effective_from' => '2026-03-15']);

    expect($this->resolver->forDate($this->user, '2026-04-01'))->toBe(1800);
});

it('does not depend on the authenticated user', function () {
    $other = User::factory()->create();
    $this->actingAs($other);

    expect($this->resolver->forDate($this->user, '2026-04-01'))->toBe(1800);
});
