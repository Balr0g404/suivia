<?php

use Illuminate\Routing\Route as RoutingRoute;
use Illuminate\Support\Facades\Route;

const DATA_ROUTE_PREFIXES = ['journal.', 'entries.', 'foods.', 'transit.', 'admin.', 'budget.', 'stats.', 'weight.'];

function dataRoutes(): array
{
    return collect(Route::getRoutes()->getRoutes())
        ->filter(fn (RoutingRoute $route) => collect(DATA_ROUTE_PREFIXES)
            ->contains(fn (string $prefix) => str_starts_with((string) $route->getName(), $prefix)))
        ->all();
}

it('finds the expected data routes', function () {
    $names = collect(dataRoutes())->map->getName()->all();

    expect($names)->toContain(
        'journal.show', 'entries.store', 'entries.update', 'entries.destroy',
        'entries.duplicate', 'foods.index', 'foods.search', 'foods.store',
        'foods.update', 'foods.destroy', 'foods.barcode',
        'transit.show', 'transit.events.store', 'transit.events.update',
        'transit.events.destroy', 'transit.events.asleep',
        'admin.users.index', 'admin.users.store',
        'budget.index', 'budget.store', 'budget.destroy', 'budget.goals.update',
        'stats.index',
        'weight.index', 'weight.store', 'weight.destroy',
        'weight.goal.store', 'weight.goal.destroy',
        'transit.interventions.index', 'transit.interventions.store', 'transit.interventions.update',
        'transit.interventions.destroy', 'transit.interventions.end',
        'transit.settings.night', 'transit.stats',
        'transit.excluded-days.store', 'transit.excluded-days.destroy',
    );
});

it('keeps every data route behind auth and verified', function () {
    foreach (dataRoutes() as $route) {
        expect($route->gatherMiddleware())
            ->toContain('auth', 'verified');
    }
});

it('requires the admin middleware on every admin route', function () {
    $adminRoutes = collect(dataRoutes())
        ->filter(fn (RoutingRoute $route) => str_starts_with((string) $route->getName(), 'admin.'));

    expect($adminRoutes)->not->toBeEmpty();

    foreach ($adminRoutes as $route) {
        expect($route->gatherMiddleware())->toContain('admin');
    }
});
