<?php

use App\Http\Requests\StatsRequest;
use App\Support\CalendarDay;
use Illuminate\Support\Facades\Validator;

function validatePeriod(array $query): Illuminate\Validation\Validator
{
    $request = StatsRequest::create('/stats', 'GET', $query);

    return Validator::make($request->all(), $request->rules());
}

it('defaults to thirty days', function () {
    $request = StatsRequest::create('/stats', 'GET');
    $request->setContainer(app())->setRedirector(app('redirect'));
    $request->validateResolved();

    expect($request->period()->key)->toBe('30');
});

it('accepts the known periods and a valid custom window', function (array $query) {
    $query = array_map(fn ($v) => $v === '__today__' ? CalendarDay::today()->toDateString() : $v, $query);

    expect(validatePeriod($query)->passes())->toBeTrue();
})->with([
    '7' => [['period' => '7']],
    '12m' => [['period' => '12m']],
    'custom' => [['period' => 'custom', 'from' => '2026-01-01', 'to' => '2026-01-31']],
    'custom ending today' => [['period' => 'custom', 'from' => '2026-01-01', 'to' => '__today__']],
]);

it('rejects invalid windows with a field error', function (array $query, string $field) {
    $query = array_map(fn ($v) => $v === '__today__' ? CalendarDay::today()->toDateString() : $v, $query);

    expect(validatePeriod($query)->errors()->keys())->toContain($field);
})->with([
    'unknown period' => [['period' => '15'], 'period'],
    'custom without from' => [['period' => 'custom', 'to' => '2026-01-31'], 'from'],
    'custom without to' => [['period' => 'custom', 'from' => '2026-01-01'], 'to'],
    'bad date' => [['period' => 'custom', 'from' => 'hier', 'to' => '2026-01-31'], 'from'],
    'inverted' => [['period' => 'custom', 'from' => '2026-02-01', 'to' => '2026-01-01'], 'to'],
    'future end' => [['period' => 'custom', 'from' => '2026-01-01', 'to' => '2999-01-01'], 'to'],
]);

it('rejects a custom window longer than 1830 days', function () {
    $to = CalendarDay::today()->toDateString();
    $from = CalendarDay::today()->subDays(1830)->toDateString();

    expect(validatePeriod(['period' => 'custom', 'from' => $from, 'to' => $to])->errors()->keys())->toContain('from');
});

it('accepts a custom window of exactly 1830 days', function () {
    $to = CalendarDay::today()->toDateString();
    $from = CalendarDay::today()->subDays(1829)->toDateString();

    expect(validatePeriod(['period' => 'custom', 'from' => $from, 'to' => $to])->passes())->toBeTrue();
});
