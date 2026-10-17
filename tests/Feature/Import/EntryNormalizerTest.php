<?php

use App\Services\Import\EntryNormalizer;
use App\Services\Import\NormalizedEntry;
use App\Services\Import\RawRow;
use App\Services\Import\Rejection;

function raw(array $overrides = []): RawRow
{
    $values = array_merge([
        'line' => 2, 'name' => 'Pomme', 'quantity' => 200, 'kcal' => 300,
        'date' => new DateTimeImmutable('2020-11-20'), 'label' => 'Déjeuner', 'error' => null,
    ], $overrides);

    return new RawRow(...$values);
}

it('normalises a valid row and converts total kcal into kcal per 100 g', function () {
    $entry = (new EntryNormalizer)->normalize(raw(['name' => '  Pomme  ']));

    expect($entry)->toBeInstanceOf(NormalizedEntry::class)
        ->and($entry->line)->toBe(2)
        ->and($entry->name)->toBe('Pomme')
        ->and($entry->quantity)->toBe(200.0)
        ->and($entry->kcalPer100g)->toBe(150.0)
        ->and($entry->date)->toBe('2020-11-20')
        ->and($entry->label)->toBe('Déjeuner');
});

it('rounds the density to two decimals', function () {
    $entry = (new EntryNormalizer)->normalize(raw(['quantity' => 30, 'kcal' => 100]));

    expect($entry->kcalPer100g)->toBe(333.33);
});

it('normalises the meal labels', function (?string $given, ?string $expected) {
    expect((new EntryNormalizer)->label($given))->toBe($expected);
})->with([
    'petit-déjeuner' => ['Petit-déjeuner', 'Petit-déjeuner'],
    'petit-déjeuner capitalised' => ['Petit-Déjeuner', 'Petit-déjeuner'],
    'déjeuner' => ['Déjeuner', 'Déjeuner'],
    'gouter' => ['Gouter', 'Goûter'],
    'diner' => ['Diner', 'Dîner'],
    'padded' => ['  Diner ', 'Dîner'],
    'custom label kept' => ['Collation', 'Collation'],
    'empty' => ['   ', null],
    'null' => [null, null],
]);

it('accepts the density bounds 0 and 900 and rejects outside them', function (float $kcal, bool $accepted) {
    $result = (new EntryNormalizer)->normalize(raw(['quantity' => 100, 'kcal' => $kcal]));

    expect($result instanceof NormalizedEntry)->toBe($accepted);
    if (! $accepted) {
        expect($result->reason)->toBe('densité hors de 0–900 kcal/100 g');
    }
})->with([
    'zero' => [0.0, true],
    'nine hundred' => [900.0, true],
    'just above' => [901.0, false],
    'negative' => [-10.0, false],
]);

it('rejects rows with a reason', function (array $overrides, string $reason) {
    $result = (new EntryNormalizer)->normalize(raw($overrides));

    expect($result)->toBeInstanceOf(Rejection::class)
        ->and($result->line)->toBe(2)
        ->and($result->reason)->toBe($reason);
})->with([
    'spreadsheet error' => [['error' => '#REF!'], 'valeur d’erreur de tableur (#REF!)'],
    'missing name' => [['name' => null], 'nom absent'],
    'blank name' => [['name' => '   '], 'nom absent'],
    'missing quantity' => [['quantity' => null], 'quantité absente ou nulle'],
    'zero quantity' => [['quantity' => 0], 'quantité absente ou nulle'],
    'text quantity' => [['quantity' => 'beaucoup'], 'quantité absente ou nulle'],
    'missing kcal' => [['kcal' => null], 'kcal absentes'],
    'missing date' => [['date' => null], 'date absente'],
    'invalid date text' => [['date' => 'pas une date'], 'date invalide'],
    'absurd year' => [['date' => new DateTimeImmutable('1850-01-01')], 'date invalide'],
]);

it('reports the first problem when quantity and kcal are both missing', function () {
    $result = (new EntryNormalizer)->normalize(raw(['quantity' => null, 'kcal' => null]));

    expect($result->reason)->toBe('quantité absente ou nulle');
});

it('reads numbers written as text with a decimal comma', function () {
    $entry = (new EntryNormalizer)->normalize(raw(['quantity' => '1,5', 'kcal' => '3']));

    expect($entry->quantity)->toBe(1.5)->and($entry->kcalPer100g)->toBe(200.0);
});

it('reads dates as Excel serial numbers, ISO text and d/m/Y text', function (mixed $value) {
    $entry = (new EntryNormalizer)->normalize(raw(['date' => $value]));

    expect($entry)->toBeInstanceOf(NormalizedEntry::class)->and($entry->date)->toBe('2020-11-20');
})->with([
    'serial' => [44155],
    'serial float' => [44155.0],
    'iso text' => ['2020-11-20'],
    'french text' => ['20/11/2020'],
]);
