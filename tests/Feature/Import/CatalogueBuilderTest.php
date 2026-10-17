<?php

use App\Services\Import\CatalogueBuilder;
use App\Services\Import\NormalizedEntry;

function entry(string $name, float $density, string $date = '2020-11-20'): NormalizedEntry
{
    return new NormalizedEntry(2, $name, 100.0, $density, $date, null);
}

it('creates one item per name, case-insensitively', function () {
    $items = (new CatalogueBuilder)->build([
        entry('Pomme', 50), entry('pomme', 60), entry('Pain', 250),
    ]);

    expect(array_keys($items))->toBe(['pomme', 'pain']);
});

it('uses the most frequent spelling, the first seen on a tie', function () {
    $items = (new CatalogueBuilder)->build([
        entry('pomme', 50), entry('Pomme', 50), entry('Pomme', 50),
        entry('Riz', 130), entry('riz', 130),
    ]);

    expect($items['pomme']->name)->toBe('Pomme')
        ->and($items['riz']->name)->toBe('Riz');
});

it('uses the median density', function (array $densities, float $median) {
    $items = (new CatalogueBuilder)->build(array_map(fn (float $d) => entry('Pomme', $d), $densities));

    expect($items['pomme']->kcalPer100g)->toBe($median);
})->with([
    'single' => [[52.0], 52.0],
    'odd' => [[100.0, 400.0, 200.0], 200.0],
    'even' => [[100.0, 200.0], 150.0],
    'rounded' => [[100.0, 100.01], 100.01],
    'robust to an outlier' => [[100.0, 105.0, 900.0], 105.0],
]);

it('records the last usage date', function () {
    $items = (new CatalogueBuilder)->build([
        entry('Pomme', 50, '2021-02-21'), entry('Pomme', 50, '2020-11-20'), entry('Pomme', 50, '2021-01-01'),
    ]);

    expect($items['pomme']->lastUsed)->toBe('2021-02-21');
});

it('lists close spelling variants without merging them', function () {
    $builder = new CatalogueBuilder;
    $items = $builder->build([
        entry('Pates asiatiques', 150), entry('Pâtes asiatiques', 160), entry('Pomme', 50),
    ]);

    expect($items)->toHaveCount(3)
        ->and($builder->nearVariants($items))->toBe([['Pates asiatiques', 'Pâtes asiatiques']]);
});

it('does not list a variant group for names that only differ by case', function () {
    $builder = new CatalogueBuilder;
    $items = $builder->build([entry('Pomme', 50), entry('pomme', 50)]);

    expect($builder->nearVariants($items))->toBe([]);
});

it('treats a trailing plural as a close variant', function () {
    $builder = new CatalogueBuilder;
    $items = $builder->build([entry('Carotte', 40), entry('Carottes', 40)]);

    expect($builder->nearVariants($items))->toBe([['Carotte', 'Carottes']]);
});
