<?php

use App\Services\Import\ImportException;
use App\Services\Import\RawRow;
use App\Services\Import\SpreadsheetReader;
use Tests\Support\Workbook;

afterEach(fn () => Workbook::cleanup());

function readAll(string $path): array
{
    return iterator_to_array((new SpreadsheetReader)->rows($path), false);
}

it('reads the Sauvegarde sheet into raw rows with their line numbers', function () {
    $path = Workbook::write(['Sauvegarde' => [
        Workbook::HEADER,
        ['Pomme', 150, 78, Workbook::date('2020-11-20'), 'Déjeuner'],
        ['Pain', 50.5, 130.25, Workbook::date('2020-11-21'), null],
    ]]);

    $rows = readAll($path);

    expect($rows)->toHaveCount(2)
        ->and($rows[0])->toBeInstanceOf(RawRow::class)
        ->and($rows[0]->line)->toBe(2)
        ->and($rows[0]->name)->toBe('Pomme')
        ->and($rows[0]->quantity)->toEqual(150)
        ->and($rows[0]->kcal)->toEqual(78)
        ->and($rows[0]->date->format('Y-m-d'))->toBe('2020-11-20')
        ->and($rows[0]->label)->toBe('Déjeuner')
        ->and($rows[0]->error)->toBeNull()
        ->and($rows[1]->line)->toBe(3)
        ->and($rows[1]->quantity)->toEqual(50.5)
        ->and($rows[1]->label)->toBeNull();
});

it('finds the columns by header whatever their order and case', function () {
    $path = Workbook::write(['Sauvegarde' => [
        ['  repas ', 'DATE', 'kcal', 'quantité (g)', 'ALIMENT'],
        ['Dîner', Workbook::date('2021-01-05'), 300, 200, 'Soupe'],
    ]]);

    $row = readAll($path)[0];

    expect($row->name)->toBe('Soupe')
        ->and($row->quantity)->toEqual(200)
        ->and($row->kcal)->toEqual(300)
        ->and($row->label)->toBe('Dîner');
});

it('skips blank rows but keeps the real line numbers', function () {
    $path = Workbook::write(['Sauvegarde' => [
        Workbook::HEADER,
        [null, null, null, null, null],
        ['Riz', 100, 130, Workbook::date('2021-02-01'), 'Déjeuner'],
    ]]);

    $rows = readAll($path);

    expect($rows)->toHaveCount(1)->and($rows[0]->line)->toBe(3);
});

it('ignores the other sheets of the workbook', function () {
    $path = Workbook::write([
        'BruteRéelle' => [Workbook::HEADER, ['Faux', 1, 1, Workbook::date('2020-01-01'), null]],
        'Sauvegarde' => [Workbook::HEADER, ['Vrai', 100, 100, Workbook::date('2020-01-02'), null]],
    ]);

    $rows = readAll($path);

    expect($rows)->toHaveCount(1)->and($rows[0]->name)->toBe('Vrai');
});

it('exposes a spreadsheet error cell instead of a value', function () {
    $path = Workbook::write(['Sauvegarde' => [
        Workbook::HEADER,
        ['Pomme', 100, 'ERRMARK', Workbook::date('2020-11-20'), null],
    ]]);
    Workbook::injectError($path, 'ERRMARK', '#REF!');

    $row = readAll($path)[0];

    expect($row->error)->toBe('#REF!')->and($row->kcal)->toBeNull();
});

it('fails clearly when the file, the sheet or a column is missing', function (callable $make, string $message) {
    expect(fn () => readAll($make()))->toThrow(ImportException::class, $message);
})->with([
    'missing file' => [fn () => '/nonexistent/file.xlsx', 'introuvable'],
    'missing sheet' => [fn () => Workbook::write(['Autre' => [Workbook::HEADER]]), 'Sauvegarde'],
    'missing column' => [fn () => Workbook::write(['Sauvegarde' => [['Aliment', 'Quantité (g)', 'Kcal', 'Date']]]), 'Repas'],
]);
