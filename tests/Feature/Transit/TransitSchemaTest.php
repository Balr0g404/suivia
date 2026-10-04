<?php

use App\Models\TransitEvent;
use App\Models\TransitIntervention;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

function rawEvent(int $userId, array $overrides = []): array
{
    return array_merge([
        'user_id' => $userId,
        'type' => 'void',
        'occurred_at' => '2026-03-05 10:00:00+00',
        'comment' => null,
        'urgency_level' => 0,
        'leak' => false,
        'asleep' => false,
        'bristol' => null,
        'stool_urgent' => null,
        'straining_or_pain' => null,
        'blood' => null,
        'created_at' => now(),
        'updated_at' => now(),
    ], $overrides);
}

it('gives users a default night window', function () {
    $user = User::factory()->create()->fresh();

    expect($user->night_starts_at)->toBe('23:00:00')
        ->and($user->night_ends_at)->toBe('07:00:00');
});

it('stores a void and a stool through the factories', function () {
    $user = User::factory()->create();

    $void = TransitEvent::factory()->for($user)->create(['urgency_level' => 3, 'leak' => true, 'asleep' => true]);
    $stool = TransitEvent::factory()->for($user)->stool()->create(['bristol' => 6, 'blood' => true]);

    expect($void->fresh())->type->toBe('void')
        ->urgency_level->toBe(3)
        ->leak->toBeTrue()
        ->asleep->toBeTrue()
        ->bristol->toBeNull()
        ->and($stool->fresh())->type->toBe('stool')
        ->bristol->toBe(6)
        ->blood->toBeTrue()
        ->urgency_level->toBeNull()
        ->asleep->toBeNull()
        ->and($user->transitEvents()->count())->toBe(2);
});

it('accepts valid raw rows of both types', function () {
    $user = User::factory()->create();

    DB::table('transit_events')->insert(rawEvent($user->id));
    DB::table('transit_events')->insert(rawEvent($user->id, [
        'type' => 'stool', 'urgency_level' => null, 'leak' => null, 'asleep' => null,
        'bristol' => 4, 'stool_urgent' => false, 'straining_or_pain' => false, 'blood' => false,
    ]));

    expect(DB::table('transit_events')->count())->toBe(2);
});

it('rejects inconsistent rows with CHECK constraints', function (array $overrides) {
    $user = User::factory()->create();

    expect(fn () => DB::table('transit_events')->insert(rawEvent($user->id, $overrides)))
        ->toThrow(QueryException::class, 'check constraint');
})->with([
    'unknown type' => [['type' => 'other']],
    'void with a bristol value' => [['bristol' => 4]],
    'void with stool flags' => [['blood' => false]],
    'void without urgency' => [['urgency_level' => null]],
    'void urgency above 4' => [['urgency_level' => 5]],
    'void urgency below 0' => [['urgency_level' => -1]],
    'void without leak' => [['leak' => null]],
    'void without asleep' => [['asleep' => null]],
    'stool without bristol' => [['type' => 'stool', 'urgency_level' => null, 'leak' => null, 'asleep' => null, 'stool_urgent' => false, 'straining_or_pain' => false, 'blood' => false]],
    'stool bristol 0' => [['type' => 'stool', 'urgency_level' => null, 'leak' => null, 'asleep' => null, 'bristol' => 0, 'stool_urgent' => false, 'straining_or_pain' => false, 'blood' => false]],
    'stool bristol 8' => [['type' => 'stool', 'urgency_level' => null, 'leak' => null, 'asleep' => null, 'bristol' => 8, 'stool_urgent' => false, 'straining_or_pain' => false, 'blood' => false]],
    'stool with void urgency' => [['type' => 'stool', 'urgency_level' => 1, 'leak' => null, 'asleep' => null, 'bristol' => 4, 'stool_urgent' => false, 'straining_or_pain' => false, 'blood' => false]],
    'stool with asleep' => [['type' => 'stool', 'urgency_level' => null, 'leak' => null, 'asleep' => true, 'bristol' => 4, 'stool_urgent' => false, 'straining_or_pain' => false, 'blood' => false]],
    'stool without blood flag' => [['type' => 'stool', 'urgency_level' => null, 'leak' => null, 'asleep' => null, 'bristol' => 4, 'stool_urgent' => false, 'straining_or_pain' => false, 'blood' => null]],
]);

function rawIntervention(int $userId, array $overrides = []): array
{
    return array_merge([
        'user_id' => $userId, 'name' => 'Probiotique', 'kind' => 'probiotic',
        'starts_on' => '2026-03-01', 'ends_on' => null, 'notes' => null,
        'created_at' => now(), 'updated_at' => now(),
    ], $overrides);
}

it('accepts valid raw interventions', function () {
    $user = User::factory()->create();

    DB::table('transit_interventions')->insert(rawIntervention($user->id));
    DB::table('transit_interventions')->insert(rawIntervention($user->id, ['ends_on' => '2026-03-01']));

    expect(DB::table('transit_interventions')->count())->toBe(2);
});

it('rejects an intervention ending before it starts', function () {
    $user = User::factory()->create();

    expect(fn () => DB::table('transit_interventions')->insert(rawIntervention($user->id, ['ends_on' => '2026-02-28'])))
        ->toThrow(QueryException::class, 'check constraint');
});

it('rejects an unknown intervention kind', function () {
    $user = User::factory()->create();

    expect(fn () => DB::table('transit_interventions')->insert(rawIntervention($user->id, ['kind' => 'magic'])))
        ->toThrow(QueryException::class, 'check constraint');
});

it('stores an intervention through its factory', function () {
    $intervention = TransitIntervention::factory()->for(User::factory())->create(['ends_on' => '2026-04-01']);

    expect($intervention->fresh())->kind->toBe('probiotic')
        ->starts_on->toDateString()->toBe('2026-01-01')
        ->ends_on->toDateString()->toBe('2026-04-01');
});

it('removes every transit row when the user is deleted', function () {
    $user = User::factory()->create();
    TransitEvent::factory()->for($user)->count(2)->create();
    TransitIntervention::factory()->for($user)->create();

    $user->delete();

    expect(TransitEvent::query()->count())->toBe(0)
        ->and(TransitIntervention::query()->count())->toBe(0);
});
