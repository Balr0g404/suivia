<?php

use App\Models\NutrientGoal;
use App\Models\User;
use App\Services\GoalProgress;

function goalTotals(array $overrides): array
{
    $empty = ['total' => null, 'counted' => 0, 'partial' => false];

    return array_merge(array_fill_keys(
        ['protein', 'carbs', 'sugars', 'fat', 'saturated_fat', 'fiber', 'salt'],
        $empty,
    ), $overrides);
}

function nutrientGoalFor(User $user, string $nutrient, string $type, float $amount): void
{
    NutrientGoal::factory()->for($user)->create(['nutrient' => $nutrient, 'type' => $type, 'amount_g' => $amount]);
}

function goalProgressOf(User $user, array $totals): array
{
    return collect(app(GoalProgress::class)->forDay($user, $totals))->keyBy('nutrient')->all();
}

beforeEach(fn () => $this->user = User::factory()->create());

it('lists nothing without goals', function () {
    expect(app(GoalProgress::class)->forDay($this->user, goalTotals([])))->toBe([]);
});

it('flags a cap that is exceeded and one that is respected', function () {
    nutrientGoalFor($this->user, 'salt', 'max', 6);
    nutrientGoalFor($this->user, 'sugars', 'max', 50);

    $result = goalProgressOf($this->user, goalTotals([
        'salt' => ['total' => 7.2, 'counted' => 3, 'partial' => false],
        'sugars' => ['total' => 20.0, 'counted' => 3, 'partial' => false],
    ]));

    expect($result['salt']['state'])->toBe('over')
        ->and($result['salt']['ratio'])->toBe(1.2)
        ->and($result['salt']['label'])->toBe('Sel')
        ->and($result['sugars']['state'])->toBe('under');
});

it('calls a cap near between 90 and 100 percent', function () {
    nutrientGoalFor($this->user, 'salt', 'max', 6);

    expect(goalProgressOf($this->user, goalTotals(['salt' => ['total' => 5.7, 'counted' => 2, 'partial' => false]]))['salt']['state'])
        ->toBe('near');
});

it('reaches a minimum only when the total covers it', function () {
    nutrientGoalFor($this->user, 'protein', 'min', 100);

    expect(goalProgressOf($this->user, goalTotals(['protein' => ['total' => 120.0, 'counted' => 3, 'partial' => false]]))['protein']['state'])->toBe('reached')
        ->and(goalProgressOf($this->user, goalTotals(['protein' => ['total' => 60.0, 'counted' => 3, 'partial' => false]]))['protein']['state'])->toBe('under');
});

it('is near a target between 90 and 110 percent', function () {
    nutrientGoalFor($this->user, 'carbs', 'target', 250);

    expect(goalProgressOf($this->user, goalTotals(['carbs' => ['total' => 240.0, 'counted' => 3, 'partial' => false]]))['carbs']['state'])->toBe('near');
});

it('never concludes from a partial total unless the known part already decides it', function () {
    nutrientGoalFor($this->user, 'salt', 'max', 6);
    nutrientGoalFor($this->user, 'fiber', 'min', 25);
    nutrientGoalFor($this->user, 'protein', 'min', 100);
    nutrientGoalFor($this->user, 'carbs', 'target', 250);

    $result = goalProgressOf($this->user, goalTotals([
        'salt' => ['total' => 3.0, 'counted' => 1, 'partial' => true],      // could still be anything: unknown
        'fiber' => ['total' => 10.0, 'counted' => 1, 'partial' => true],    // minimum not yet reached: unknown, not missed
        'protein' => ['total' => 130.0, 'counted' => 2, 'partial' => true], // lower bound already above minimum: reached
        'carbs' => ['total' => 240.0, 'counted' => 1, 'partial' => true],   // target: unknown
    ]));

    expect($result['salt']['state'])->toBe('unknown')
        ->and($result['salt']['partial'])->toBeTrue()
        ->and($result['fiber']['state'])->toBe('unknown')
        ->and($result['protein']['state'])->toBe('reached')
        ->and($result['carbs']['state'])->toBe('unknown');
});

it('declares a cap exceeded even on a partial total because the missing part can only add', function () {
    nutrientGoalFor($this->user, 'salt', 'max', 6);

    expect(goalProgressOf($this->user, goalTotals(['salt' => ['total' => 7.0, 'counted' => 1, 'partial' => true]]))['salt']['state'])->toBe('over');
});

it('is unknown when nothing was recorded', function () {
    nutrientGoalFor($this->user, 'salt', 'max', 6);

    $result = goalProgressOf($this->user, goalTotals([]))['salt'];

    expect($result['state'])->toBe('unknown')->and($result['total_g'])->toBeNull()->and($result['ratio'])->toBeNull();
});

it('ignores other users goals', function () {
    nutrientGoalFor(User::factory()->create(), 'salt', 'max', 6);

    expect(app(GoalProgress::class)->forDay($this->user, goalTotals([])))->toBe([]);
});

it('compares the exact total, not a rounded ratio', function () {
    nutrientGoalFor($this->user, 'salt', 'max', 5);
    nutrientGoalFor($this->user, 'protein', 'min', 50);

    $result = goalProgressOf($this->user, goalTotals([
        'salt' => ['total' => 5.02, 'counted' => 2, 'partial' => false],
        'protein' => ['total' => 49.8, 'counted' => 1, 'partial' => true],
    ]));

    expect($result['salt']['state'])->toBe('over')
        ->and($result['protein']['state'])->toBe('unknown');
});
