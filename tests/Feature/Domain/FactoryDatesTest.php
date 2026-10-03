<?php

use App\Models\CalorieBudget;
use App\Models\User;
use App\Models\WeightEntry;

it('gives weight entries distinct default dates for one user', function () {
    $user = User::factory()->create();

    WeightEntry::factory()->for($user)->count(40)->create();

    expect($user->weightEntries()->count())->toBe(40);
});

it('gives calorie budgets distinct default effective dates for one user', function () {
    $user = User::factory()->create();

    CalorieBudget::factory()->for($user)->count(40)->create();

    expect($user->calorieBudgets()->count())->toBe(40);
});
