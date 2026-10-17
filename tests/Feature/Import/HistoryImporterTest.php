<?php

use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;
use App\Services\Import\HistoryImporter;
use App\Services\Import\ImportException;
use Tests\Support\Workbook;

afterEach(fn () => Workbook::cleanup());

function importer(): HistoryImporter
{
    return app(HistoryImporter::class);
}

function sheet(array ...$rows): string
{
    return Workbook::write(['Sauvegarde' => [Workbook::HEADER, ...$rows]]);
}

function line(string $name, float $quantity, float $kcal, string $date, ?string $label = 'Déjeuner'): array
{
    return [$name, $quantity, $kcal, Workbook::date($date), $label];
}

function entriesOf(User $user)
{
    return FoodEntry::query()->withoutGlobalScopes()->where('user_id', $user->id)->orderBy('id')->get();
}

function foodsOf(User $user)
{
    return Food::query()->withoutGlobalScopes()->where('user_id', $user->id)->orderBy('id')->get();
}

it('imports valid rows with normalised labels and densities', function () {
    $user = User::factory()->create();
    $path = sheet(
        line('Pomme', 200, 300, '2020-11-20', 'Petit-Déjeuner'),
        line('Pain', 50, 130, '2020-11-20', 'Gouter'),
        line('Soupe', 300, 150, '2020-11-21', 'Diner'),
    );

    $report = importer()->import($user, $path);

    expect($report->linesRead)->toBe(3)->and($report->imported)->toBe(3)->and($report->alreadyPresent)->toBe(0);

    $entries = entriesOf($user);
    expect($entries)->toHaveCount(3)
        ->and($entries[0]->name)->toBe('Pomme')
        ->and($entries[0]->label)->toBe('Petit-déjeuner')
        ->and((float) $entries[0]->quantity_g)->toBe(200.0)
        ->and((float) $entries[0]->kcal_per_100g)->toBe(150.0)
        ->and($entries[0]->date->toDateString())->toBe('2020-11-20')
        ->and($entries[0]->eaten_at)->toBeNull()
        ->and($entries[0]->protein_per_100g)->toBeNull()
        ->and($entries[1]->label)->toBe('Goûter')
        ->and($entries[2]->label)->toBe('Dîner');
});

it('lists the rejected rows with line number and reason and imports the rest', function () {
    $user = User::factory()->create();
    $path = sheet(
        line('Pomme', 200, 300, '2020-11-20'),
        ['Vide', null, 50, Workbook::date('2020-11-20'), 'Déjeuner'],
        ['Sans kcal', 100, null, Workbook::date('2020-11-20'), 'Déjeuner'],
        line('Énorme', 100, 950, '2020-11-20'),
    );

    $report = importer()->import($user, $path);

    expect($report->imported)->toBe(1)
        ->and(collect($report->rejections)->map(fn ($r) => [$r->line, $r->reason])->all())->toBe([
            [3, 'quantité absente ou nulle'],
            [4, 'kcal absentes'],
            [5, 'densité hors de 0–900 kcal/100 g'],
        ]);
});

it('is idempotent: running twice adds nothing', function () {
    $user = User::factory()->create();
    $path = sheet(line('Pomme', 200, 300, '2020-11-20'), line('Pain', 50, 130, '2020-11-21'));

    importer()->import($user, $path);
    $second = importer()->import($user, $path);

    expect($second->imported)->toBe(0)->and($second->alreadyPresent)->toBe(2)
        ->and(entriesOf($user))->toHaveCount(2)
        ->and($second->foodsCreated)->toBe(0)
        ->and(foodsOf($user))->toHaveCount(2);
});

it('keeps legitimate duplicates of the same day and does not duplicate them on a rerun', function () {
    $user = User::factory()->create();
    $path = sheet(line('Pomme', 100, 52, '2020-11-20'), line('pomme', 100, 52, '2020-11-20'));

    $first = importer()->import($user, $path);
    $second = importer()->import($user, $path);

    expect($first->imported)->toBe(2)
        ->and($second->imported)->toBe(0)->and($second->alreadyPresent)->toBe(2)
        ->and(entriesOf($user))->toHaveCount(2);
});

it('completes a partial earlier import', function () {
    $user = User::factory()->create();
    FoodEntry::factory()->for($user)->create([
        'date' => '2020-11-20', 'name' => 'Pomme', 'quantity_g' => 100, 'kcal_per_100g' => 52, 'label' => 'Déjeuner', 'meal' => 'dejeuner',
    ]);
    $path = sheet(line('Pomme', 100, 52, '2020-11-20'), line('Pomme', 100, 52, '2020-11-20'), line('Pain', 50, 130, '2020-11-21'));

    $report = importer()->import($user, $path);

    expect($report->imported)->toBe(2)->and($report->alreadyPresent)->toBe(1)
        ->and(entriesOf($user))->toHaveCount(3);
});

it('does not count another users entries as already present and leaves them untouched', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();
    $otherEntry = FoodEntry::factory()->for($other)->create([
        'date' => '2020-11-20', 'name' => 'Pomme', 'quantity_g' => 100, 'kcal_per_100g' => 52, 'label' => 'Déjeuner', 'meal' => 'dejeuner',
    ]);
    $otherFood = Food::factory()->for($other)->create(['name' => 'Pomme', 'kcal_per_100g' => 99]);

    $report = importer()->import($user, sheet(line('Pomme', 100, 52, '2020-11-20')));

    expect($report->imported)->toBe(1)->and($report->alreadyPresent)->toBe(0)
        ->and(entriesOf($other))->toHaveCount(1)
        ->and($otherEntry->fresh()->food_id)->toBeNull()
        ->and((float) $otherFood->fresh()->kcal_per_100g)->toBe(99.0)
        ->and(foodsOf($user))->toHaveCount(1);
});

it('creates the catalogue with median density, majority spelling and last usage, and links the entries', function () {
    $user = User::factory()->create();
    $path = sheet(
        line('Pomme', 100, 50, '2020-11-20'),
        line('pomme', 100, 60, '2021-02-21'),
        line('Pomme', 100, 70, '2021-01-01'),
    );

    $report = importer()->import($user, $path);

    $foods = foodsOf($user);
    expect($report->foodsCreated)->toBe(1)->and($foods)->toHaveCount(1)
        ->and($foods[0]->name)->toBe('Pomme')
        ->and((float) $foods[0]->kcal_per_100g)->toBe(60.0)
        ->and($foods[0]->last_used_at->toDateString())->toBe('2021-02-21');

    expect(entriesOf($user)->pluck('food_id')->unique()->all())->toBe([$foods[0]->id]);
});

it('links to an existing catalogue food without modifying it', function () {
    $user = User::factory()->create();
    $food = Food::factory()->for($user)->create(['name' => 'POMME', 'kcal_per_100g' => 40, 'last_used_at' => null]);

    $report = importer()->import($user, sheet(line('Pomme', 100, 52, '2020-11-20')));

    expect($report->foodsCreated)->toBe(0)->and($report->foodsLinked)->toBe(1)
        ->and(foodsOf($user))->toHaveCount(1)
        ->and((float) $food->fresh()->kcal_per_100g)->toBe(40.0)
        ->and($food->fresh()->last_used_at)->toBeNull()
        ->and(entriesOf($user)[0]->food_id)->toBe($food->id);
});

it('reports close spelling variants without merging them', function () {
    $user = User::factory()->create();
    $path = sheet(line('Pates asiatiques', 100, 150, '2020-11-20'), line('Pâtes asiatiques', 100, 150, '2020-11-21'));

    $report = importer()->import($user, $path);

    expect($report->variants)->toBe([['Pates asiatiques', 'Pâtes asiatiques']])
        ->and(foodsOf($user))->toHaveCount(2);
});

it('writes nothing in dry-run mode but reports the same figures', function () {
    $user = User::factory()->create();
    $path = sheet(line('Pomme', 100, 52, '2020-11-20'), ['Vide', null, 5, Workbook::date('2020-11-20'), null]);

    $dry = importer()->import($user, $path, dryRun: true);

    expect($dry->dryRun)->toBeTrue()->and($dry->imported)->toBe(1)->and($dry->foodsCreated)->toBe(1)
        ->and($dry->rejections)->toHaveCount(1)
        ->and(entriesOf($user))->toHaveCount(0)->and(foodsOf($user))->toHaveCount(0);

    $real = importer()->import($user, $path);

    expect($real->imported)->toBe($dry->imported)->and($real->foodsCreated)->toBe($dry->foodsCreated)
        ->and(entriesOf($user))->toHaveCount(1);
});

it('writes nothing when the file cannot be read', function () {
    $user = User::factory()->create();

    expect(fn () => importer()->import($user, '/nonexistent.xlsx'))->toThrow(ImportException::class)
        ->and(entriesOf($user))->toHaveCount(0);
});

it('imports more rows than one insert batch', function () {
    $user = User::factory()->create();
    $rows = [];
    for ($i = 0; $i < 1200; $i++) {
        $rows[] = line('Aliment '.($i % 40), 100, 100 + ($i % 7), '2020-11-'.str_pad((string) (1 + $i % 28), 2, '0', STR_PAD_LEFT), 'Déjeuner');
    }

    $report = importer()->import($user, sheet(...$rows));

    expect($report->linesRead)->toBe(1200)->and($report->imported + $report->alreadyPresent)->toBe(1200)
        ->and(entriesOf($user)->count())->toBe($report->imported);
});
