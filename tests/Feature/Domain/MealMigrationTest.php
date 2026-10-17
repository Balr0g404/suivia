<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

const MEAL_MIGRATION = 'database/migrations/2026_10_18_100000_add_meal_to_food_entries_table.php';

it('files existing labels under the five meals and keeps the label', function () {
    $user = User::factory()->create();

    Artisan::call('migrate:rollback', ['--path' => MEAL_MIGRATION]);
    expect(Schema::hasColumn('food_entries', 'meal'))->toBeFalse();

    $insert = fn (?string $label) => DB::table('food_entries')->insertGetId([
        'user_id' => $user->id,
        'date' => '2026-03-01',
        'label' => $label,
        'name' => 'Pâtes',
        'quantity_g' => 100,
        'kcal_per_100g' => 350,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $ids = [
        'Déjeuner' => $insert('Déjeuner'),
        'diner' => $insert('diner'),
        'Collation' => $insert('Collation'),
        'null' => $insert(null),
    ];

    Artisan::call('migrate', ['--path' => MEAL_MIGRATION]);

    $row = fn (int $id) => DB::table('food_entries')->find($id);
    expect($row($ids['Déjeuner'])->meal)->toBe('dejeuner')
        ->and($row($ids['diner'])->meal)->toBe('diner')
        ->and($row($ids['Collation'])->meal)->toBe('autre')
        ->and($row($ids['null'])->meal)->toBe('autre')
        ->and($row($ids['Collation'])->label)->toBe('Collation')
        ->and($row($ids['null'])->label)->toBeNull();
});

it('rolls back without touching the label', function () {
    $user = User::factory()->create();
    DB::table('food_entries')->insert([
        'user_id' => $user->id, 'date' => '2026-03-01', 'label' => 'Goûter', 'meal' => 'gouter',
        'name' => 'Pomme', 'quantity_g' => 100, 'kcal_per_100g' => 52,
        'created_at' => now(), 'updated_at' => now(),
    ]);

    Artisan::call('migrate:rollback', ['--path' => MEAL_MIGRATION]);

    expect(DB::table('food_entries')->value('label'))->toBe('Goûter');

    Artisan::call('migrate', ['--path' => MEAL_MIGRATION]);
});
