<?php

use App\Models\NutrientGoal;
use App\Models\User;

function nutrientGoalRows(User $user): array
{
    return NutrientGoal::query()->withoutGlobalScopes()->where('user_id', $user->id)
        ->orderBy('nutrient')->get()->mapWithKeys(fn (NutrientGoal $goal) => [$goal->nutrient => [$goal->type, (float) $goal->amount_g]])->all();
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('saves goals and replaces the whole set', function () {
    $this->put(route('budget.goals.update'), ['goals' => [
        'salt' => ['type' => 'max', 'amount_g' => 6],
        'protein' => ['type' => 'min', 'amount_g' => 110.5],
    ]])->assertRedirect(route('budget.index'));

    expect(nutrientGoalRows($this->user))->toBe(['protein' => ['min', 110.5], 'salt' => ['max', 6.0]]);

    $this->put(route('budget.goals.update'), ['goals' => [
        'salt' => ['type' => 'target', 'amount_g' => 5],
    ]])->assertSessionHasNoErrors();

    expect(nutrientGoalRows($this->user))->toBe(['salt' => ['target', 5.0]]);
});

it('removes a goal sent with an empty amount', function () {
    NutrientGoal::factory()->for($this->user)->create(['nutrient' => 'salt', 'type' => 'max', 'amount_g' => 6]);

    $this->put(route('budget.goals.update'), ['goals' => ['salt' => ['type' => 'max', 'amount_g' => '']]])
        ->assertSessionHasNoErrors();

    expect(nutrientGoalRows($this->user))->toBe([]);
});

it('rejects invalid goals', function (array $goals, string $field) {
    $this->put(route('budget.goals.update'), ['goals' => $goals])->assertSessionHasErrors($field);

    expect(nutrientGoalRows($this->user))->toBe([]);
})->with([
    'zero amount' => [['salt' => ['type' => 'max', 'amount_g' => 0]], 'goals.salt.amount_g'],
    'negative amount' => [['salt' => ['type' => 'max', 'amount_g' => -1]], 'goals.salt.amount_g'],
    'too large' => [['salt' => ['type' => 'max', 'amount_g' => 2001]], 'goals.salt.amount_g'],
    'unknown type' => [['salt' => ['type' => 'floor', 'amount_g' => 5]], 'goals.salt.type'],
    'missing type' => [['salt' => ['amount_g' => 5]], 'goals.salt.type'],
    'unknown nutrient' => [['zinc' => ['type' => 'max', 'amount_g' => 5]], 'goals'],
]);

it('keeps goals private to their owner', function () {
    $other = User::factory()->create();
    NutrientGoal::factory()->for($other)->create(['nutrient' => 'salt', 'type' => 'max', 'amount_g' => 6]);

    $this->put(route('budget.goals.update'), ['goals' => ['salt' => ['type' => 'min', 'amount_g' => 2]]]);

    expect(nutrientGoalRows($other))->toBe(['salt' => ['max', 6.0]])->and(nutrientGoalRows($this->user))->toBe(['salt' => ['min', 2.0]]);
});

it('redirects guests to login', function () {
    auth()->logout();

    $this->put(route('budget.goals.update'), ['goals' => []])->assertRedirect(route('login'));
});

it('shows the seven nutrients with their defaults and saved goals on the budget page', function () {
    NutrientGoal::factory()->for($this->user)->create(['nutrient' => 'salt', 'type' => 'max', 'amount_g' => 6]);

    $this->get(route('budget.index'))->assertOk()->assertInertia(fn ($page) => $page
        ->has('nutrient_goals', 7)
        ->where('nutrient_goals.0.nutrient', 'protein')
        ->where('nutrient_goals.0.default_type', 'min')
        ->where('nutrient_goals.0.goal', null)
        ->where('nutrient_goals.6.nutrient', 'salt')
        ->where('nutrient_goals.6.label', 'Sel')
        ->where('nutrient_goals.6.goal.type', 'max')
        ->where('nutrient_goals.6.goal.amount_g', 6));
});

it('adds the goal progress to the journal', function () {
    NutrientGoal::factory()->for($this->user)->create(['nutrient' => 'salt', 'type' => 'max', 'amount_g' => 6]);

    $this->get(route('journal.show', '2026-03-01'))->assertInertia(fn ($page) => $page
        ->has('goals', 1)
        ->where('goals.0.nutrient', 'salt')
        ->where('goals.0.state', 'unknown'));
});
