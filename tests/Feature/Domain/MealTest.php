<?php

use App\Enums\Meal;

it('maps free-text labels to meals regardless of case and accents', function (?string $label, Meal $expected) {
    expect(Meal::fromLabel($label))->toBe($expected);
})->with([
    ['Déjeuner', Meal::Dejeuner],
    ['DEJEUNER', Meal::Dejeuner],
    [' goûter ', Meal::Gouter],
    ['Dîner', Meal::Diner],
    ['Petit-déjeuner', Meal::PetitDejeuner],
    ['petit dejeuner', Meal::PetitDejeuner],
    ['petit-déj', Meal::PetitDejeuner],
    ['collation 10h', Meal::Autre],
    ['', Meal::Autre],
    [null, Meal::Autre],
]);

it('suggests a meal from the time of day', function (string $time, Meal $expected) {
    expect(Meal::suggestedAt($time))->toBe($expected);
})->with([
    ['00:00', Meal::PetitDejeuner],
    ['10:59', Meal::PetitDejeuner],
    ['11:00', Meal::Dejeuner],
    ['14:59', Meal::Dejeuner],
    ['15:00', Meal::Gouter],
    ['17:59', Meal::Gouter],
    ['18:00', Meal::Diner],
    ['23:59', Meal::Diner],
]);

it('exposes French labels in day order', function () {
    expect(array_map(fn (Meal $meal) => $meal->label(), Meal::cases()))
        ->toBe(['Petit-déjeuner', 'Déjeuner', 'Goûter', 'Dîner', 'Autre']);
});
