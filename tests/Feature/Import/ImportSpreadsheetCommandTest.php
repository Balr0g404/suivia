<?php

use App\Models\FoodEntry;
use App\Models\User;
use Tests\Support\Workbook;

afterEach(fn () => Workbook::cleanup());

function workbookWith(array ...$rows): string
{
    return Workbook::write(['Sauvegarde' => [Workbook::HEADER, ...$rows]]);
}

function importedCount(User $user): int
{
    return FoodEntry::query()->withoutGlobalScopes()->where('user_id', $user->id)->count();
}

it('imports into the only user and prints the report', function () {
    $user = User::factory()->create();
    $path = workbookWith(
        ['Pomme', 200, 300, Workbook::date('2020-11-20'), 'Déjeuner'],
        ['Vide', null, 50, Workbook::date('2020-11-20'), 'Déjeuner'],
    );

    $this->artisan('diet:import-spreadsheet', ['path' => $path])
        ->expectsOutputToContain('Lignes lues : 2')
        ->expectsOutputToContain('Importées : 1')
        ->expectsOutputToContain('Écartées : 1')
        ->expectsOutputToContain('ligne 3 : quantité absente ou nulle')
        ->expectsOutputToContain('Aliments créés : 1')
        ->assertSuccessful();

    expect(importedCount($user))->toBe(1);
});

it('targets the user given by e-mail whatever the case', function () {
    User::factory()->create();
    $target = User::factory()->create(['email' => 'cible@example.com']);

    $this->artisan('diet:import-spreadsheet', [
        'path' => workbookWith(['Pomme', 100, 52, Workbook::date('2020-11-20'), null]),
        '--user' => 'CIBLE@Example.com',
    ])->assertSuccessful();

    expect(importedCount($target))->toBe(1)->and(FoodEntry::query()->withoutGlobalScopes()->count())->toBe(1);
});

it('refuses an unknown user', function () {
    User::factory()->create();

    $this->artisan('diet:import-spreadsheet', [
        'path' => workbookWith(['Pomme', 100, 52, Workbook::date('2020-11-20'), null]),
        '--user' => 'inconnu@example.com',
    ])->expectsOutputToContain('Aucun compte')->assertFailed();

    expect(FoodEntry::query()->withoutGlobalScopes()->count())->toBe(0);
});

it('requires --user when several users exist', function () {
    User::factory()->count(2)->create();

    $this->artisan('diet:import-spreadsheet', [
        'path' => workbookWith(['Pomme', 100, 52, Workbook::date('2020-11-20'), null]),
    ])->expectsOutputToContain('--user')->assertFailed();

    expect(FoodEntry::query()->withoutGlobalScopes()->count())->toBe(0);
});

it('fails when there is no user at all', function () {
    $this->artisan('diet:import-spreadsheet', [
        'path' => workbookWith(['Pomme', 100, 52, Workbook::date('2020-11-20'), null]),
    ])->assertFailed();
});

it('writes nothing with --dry-run but prints the report', function () {
    $user = User::factory()->create();

    $this->artisan('diet:import-spreadsheet', [
        'path' => workbookWith(['Pomme', 100, 52, Workbook::date('2020-11-20'), null]),
        '--dry-run' => true,
    ])
        ->expectsOutputToContain('Simulation : aucune donnée écrite.')
        ->expectsOutputToContain('Importées : 1')
        ->assertSuccessful();

    expect(importedCount($user))->toBe(0);
});

it('does not add anything when run twice', function () {
    $user = User::factory()->create();
    $path = workbookWith(['Pomme', 100, 52, Workbook::date('2020-11-20'), 'Déjeuner']);

    $this->artisan('diet:import-spreadsheet', ['path' => $path])->assertSuccessful();
    $this->artisan('diet:import-spreadsheet', ['path' => $path])
        ->expectsOutputToContain('Importées : 0')
        ->expectsOutputToContain('Déjà présentes : 1')
        ->assertSuccessful();

    expect(importedCount($user))->toBe(1);
});

it('prints the close spelling variants', function () {
    User::factory()->create();

    $this->artisan('diet:import-spreadsheet', [
        'path' => workbookWith(
            ['Pates asiatiques', 100, 150, Workbook::date('2020-11-20'), null],
            ['Pâtes asiatiques', 100, 150, Workbook::date('2020-11-21'), null],
        ),
    ])
        ->expectsOutputToContain('Variantes orthographiques proches')
        ->expectsOutputToContain('Pates asiatiques / Pâtes asiatiques')
        ->assertSuccessful();
});

it('fails cleanly on a missing or unreadable file', function () {
    User::factory()->create();

    $this->artisan('diet:import-spreadsheet', ['path' => '/nonexistent.xlsx'])
        ->expectsOutputToContain('introuvable')
        ->assertFailed();
});
