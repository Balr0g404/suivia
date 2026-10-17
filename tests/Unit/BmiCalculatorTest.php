<?php

use App\Services\BmiCalculator;

it('computes the BMI rounded to one decimal', function () {
    expect(BmiCalculator::bmi(70.0, 175))->toBe(22.9)
        ->and(BmiCalculator::bmi(100.0, 100))->toBe(100.0)
        ->and(BmiCalculator::bmi(53.5, 170))->toBe(18.5);
});

it('classifies the WHO boundaries at a height of one metre', function (float $weight, string $category) {
    expect(BmiCalculator::describe($weight, 100)['category'])->toBe($category);
})->with([
    'just under normal' => [18.4, 'underweight'],
    'normal lower bound' => [18.5, 'normal'],
    'normal upper' => [24.9, 'normal'],
    'overweight bound' => [25.0, 'overweight'],
    'overweight upper' => [29.9, 'overweight'],
    'obese 1 bound' => [30.0, 'obese_1'],
    'obese 1 upper' => [34.9, 'obese_1'],
    'obese 2 bound' => [35.0, 'obese_2'],
    'obese 2 upper' => [39.9, 'obese_2'],
    'obese 3 bound' => [40.0, 'obese_3'],
]);

it('classifies on the rounded value so display and category agree', function () {
    // 53.4 kg at 1.70 m = 18.477 -> displayed 18.5 -> normal
    $described = BmiCalculator::describe(53.4, 170);

    expect($described['value'])->toBe(18.5)->and($described['category'])->toBe('normal');
    // 53.3 kg = 18.442 -> displayed 18.4 -> underweight
    expect(BmiCalculator::describe(53.3, 170)['category'])->toBe('underweight');
});

it('returns French labels', function (string $category, string $label) {
    expect(BmiCalculator::label($category))->toBe($label);
})->with([
    ['underweight', 'Insuffisance pondérale'],
    ['normal', 'Corpulence normale'],
    ['overweight', 'Surpoids'],
    ['obese_1', 'Obésité modérée'],
    ['obese_2', 'Obésité sévère'],
    ['obese_3', 'Obésité massive'],
]);

it('accepts a decimal string weight and returns null without a height', function () {
    expect(BmiCalculator::describe('70.0', 175)['value'])->toBe(22.9)
        ->and(BmiCalculator::describe(70.0, null))->toBeNull();
});
