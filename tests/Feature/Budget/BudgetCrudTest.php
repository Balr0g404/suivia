<?php

use App\Models\CalorieBudget;
use App\Models\User;
use App\Support\CalendarDay;

function budgetCount(User $user): int
{
    return CalorieBudget::query()->withoutGlobalScopes()->where('user_id', $user->id)->count();
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->today = CalendarDay::today();
});

it('creates a budget', function () {
    $this->actingAs($this->user)
        ->post(route('budget.store'), ['daily_kcal' => 1900, 'effective_from' => $this->today->toDateString()])
        ->assertRedirect(route('budget.index'));

    $budget = CalorieBudget::query()->withoutGlobalScopes()->where('user_id', $this->user->id)->sole();
    expect($budget->daily_kcal)->toBe(1900)
        ->and($budget->effective_from->toDateString())->toBe($this->today->toDateString());
});

it('replaces the value when the effective date is already used', function () {
    $date = $this->today->toDateString();
    $this->actingAs($this->user);

    $this->post(route('budget.store'), ['daily_kcal' => 1900, 'effective_from' => $date])->assertRedirect();
    $this->post(route('budget.store'), ['daily_kcal' => 2100, 'effective_from' => $date])->assertRedirect(route('budget.index'));

    expect(budgetCount($this->user))->toBe(1)
        ->and(CalorieBudget::query()->withoutGlobalScopes()->where('user_id', $this->user->id)->value('daily_kcal'))->toBe(2100);
});

it('accepts the exact bounds', function (int $kcal, string $dateExpression) {
    $date = (new DateTimeImmutable($dateExpression))->format('Y-m-d');

    $this->actingAs($this->user)
        ->post(route('budget.store'), ['daily_kcal' => $kcal, 'effective_from' => $date])
        ->assertSessionHasNoErrors();

    expect(budgetCount($this->user))->toBe(1);
})->with([
    'minimum kcal' => [500, 'today'],
    'maximum kcal' => [6000, 'today'],
    'earliest date' => [2000, '2000-01-01'],
    'latest date' => [2000, '+1 year'],
]);

it('rejects invalid input', function (array $overrides, string $field) {
    $payload = array_merge(['daily_kcal' => 2000, 'effective_from' => CalendarDay::today()->toDateString()], $overrides);

    $this->actingAs($this->user)->post(route('budget.store'), $payload)->assertSessionHasErrors($field);

    expect(budgetCount($this->user))->toBe(0);
})->with([
    'below minimum' => [['daily_kcal' => 499], 'daily_kcal'],
    'above maximum' => [['daily_kcal' => 6001], 'daily_kcal'],
    'not a number' => [['daily_kcal' => 'beaucoup'], 'daily_kcal'],
    'decimal' => [['daily_kcal' => '1999.5'], 'daily_kcal'],
    'missing kcal' => [['daily_kcal' => ''], 'daily_kcal'],
    'missing date' => [['effective_from' => ''], 'effective_from'],
    'not a date' => [['effective_from' => 'demain'], 'effective_from'],
    'before 2000' => [['effective_from' => '1999-12-31'], 'effective_from'],
    'too far ahead' => [['effective_from' => '+2 years'], 'effective_from'],
]);

it('rejects a date just past one year ahead', function () {
    $date = CalendarDay::today()->addYear()->addDay()->toDateString();

    $this->actingAs($this->user)
        ->post(route('budget.store'), ['daily_kcal' => 2000, 'effective_from' => $date])
        ->assertSessionHasErrors('effective_from');
});

it('deletes a budget, even the only one', function () {
    $budget = CalorieBudget::factory()->for($this->user)->create(['effective_from' => $this->today->toDateString()]);

    $this->actingAs($this->user)
        ->delete(route('budget.destroy', $budget))
        ->assertRedirect(route('budget.index'));

    expect(budgetCount($this->user))->toBe(0);
});

it('answers 404 for another users budget and leaves it untouched', function () {
    $other = User::factory()->create();
    $budget = CalorieBudget::factory()->for($other)->create();

    $this->actingAs($this->user)->delete(route('budget.destroy', $budget))->assertNotFound();

    expect(budgetCount($other))->toBe(1);
});

it('does not touch another users budget with the same date', function () {
    $other = User::factory()->create();
    CalorieBudget::factory()->for($other)->create(['daily_kcal' => 1500, 'effective_from' => $this->today->toDateString()]);

    $this->actingAs($this->user)
        ->post(route('budget.store'), ['daily_kcal' => 2300, 'effective_from' => $this->today->toDateString()])
        ->assertRedirect();

    expect(CalorieBudget::query()->withoutGlobalScopes()->where('user_id', $other->id)->value('daily_kcal'))->toBe(1500)
        ->and(budgetCount($this->user))->toBe(1);
});

it('is applied by the journal from its effective date', function () {
    $this->actingAs($this->user);
    $this->post(route('budget.store'), ['daily_kcal' => 1900, 'effective_from' => $this->today->toDateString()]);
    $this->post(route('budget.store'), ['daily_kcal' => 2400, 'effective_from' => $this->today->addDays(3)->toDateString()]);

    $this->get(route('journal.show'))->assertInertia(fn ($page) => $page->where('budget.kcal', 1900));
    $this->get(route('journal.show', $this->today->addDays(3)->toDateString()))
        ->assertInertia(fn ($page) => $page->where('budget.kcal', 2400));
});

it('requires authentication and verification for every write', function () {
    $budget = CalorieBudget::factory()->create();

    $this->post(route('budget.store'), [])->assertRedirect(route('login'));
    $this->delete(route('budget.destroy', $budget))->assertRedirect(route('login'));
    $this->actingAs(User::factory()->unverified()->create())
        ->post(route('budget.store'), [])->assertRedirect(route('verification.notice'));
});
