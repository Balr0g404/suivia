<?php

use App\Services\BudgetGauge;

it('has no status without a budget', function () {
    expect(BudgetGauge::summarize(500, null))->toBe([
        'kcal' => null, 'consumed' => 500.0, 'remaining' => null, 'ratio' => null, 'status' => 'none',
    ]);
});

it('classifies consumption against the budget', function (float $consumed, string $status) {
    expect(BudgetGauge::summarize($consumed, 2000)['status'])->toBe($status);
})->with([
    'empty day' => [0, 'under'],
    'exactly 90 %' => [1800, 'under'],
    'just above 90 %' => [1800.01, 'near'],
    'exactly 100 %' => [2000, 'near'],
    'just above 100 %' => [2000.01, 'over'],
]);

it('reports remaining kcal and overrun as a negative remainder', function () {
    expect(BudgetGauge::summarize(1500, 2000))->toMatchArray(['remaining' => 500.0, 'ratio' => 0.75])
        ->and(BudgetGauge::summarize(2300, 2000)['remaining'])->toBe(-300.0);
});

it('does not divide by a zero budget', function () {
    expect(BudgetGauge::summarize(100, 0))->toMatchArray(['ratio' => null, 'status' => 'over']);
});
