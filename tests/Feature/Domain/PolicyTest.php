<?php

use App\Models\CalorieBudget;
use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;
use App\Models\WeightEntry;
use App\Models\WeightGoal;
use Illuminate\Support\Facades\Gate;

dataset('resources', [
    'calorie budget' => [fn (User $u) => CalorieBudget::factory()->for($u)->create()],
    'food' => [fn (User $u) => Food::factory()->for($u)->create()],
    'food entry' => [fn (User $u) => FoodEntry::factory()->for($u)->create()],
    'weight entry' => [fn (User $u) => WeightEntry::factory()->for($u)->create()],
    'weight goal' => [fn (User $u) => WeightGoal::factory()->for($u)->create()],
]);

it('lets the owner view, update and delete', function (Closure $make) {
    $owner = User::factory()->create();
    $model = $make($owner);
    $gate = Gate::forUser($owner);

    expect($gate->allows('view', $model))->toBeTrue()
        ->and($gate->allows('update', $model))->toBeTrue()
        ->and($gate->allows('delete', $model))->toBeTrue();
})->with('resources');

it('denies another user every action', function (Closure $make) {
    $model = $make(User::factory()->create());
    $gate = Gate::forUser(User::factory()->create());

    expect($gate->allows('view', $model))->toBeFalse()
        ->and($gate->allows('update', $model))->toBeFalse()
        ->and($gate->allows('delete', $model))->toBeFalse();
})->with('resources');

it('allows an authenticated user to create', function () {
    $gate = Gate::forUser(User::factory()->create());

    expect($gate->allows('create', FoodEntry::class))->toBeTrue()
        ->and($gate->allows('create', Food::class))->toBeTrue();
});
