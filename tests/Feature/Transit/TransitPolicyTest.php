<?php

use App\Models\TransitEvent;
use App\Models\TransitIntervention;
use App\Models\User;
use Illuminate\Support\Facades\Gate;

dataset('transit resources', [
    'event' => [fn (User $u) => TransitEvent::factory()->for($u)->create()],
    'intervention' => [fn (User $u) => TransitIntervention::factory()->for($u)->create()],
]);

it('lets the owner view, update and delete', function (Closure $make) {
    $owner = User::factory()->create();
    $model = $make($owner);
    $gate = Gate::forUser($owner);

    expect($gate->allows('view', $model))->toBeTrue()
        ->and($gate->allows('update', $model))->toBeTrue()
        ->and($gate->allows('delete', $model))->toBeTrue();
})->with('transit resources');

it('denies another user every action', function (Closure $make) {
    $model = $make(User::factory()->create());
    $gate = Gate::forUser(User::factory()->create());

    expect($gate->allows('view', $model))->toBeFalse()
        ->and($gate->allows('update', $model))->toBeFalse()
        ->and($gate->allows('delete', $model))->toBeFalse();
})->with('transit resources');

it('allows an authenticated user to create', function () {
    $gate = Gate::forUser(User::factory()->create());

    expect($gate->allows('create', TransitEvent::class))->toBeTrue()
        ->and($gate->allows('create', TransitIntervention::class))->toBeTrue();
});
