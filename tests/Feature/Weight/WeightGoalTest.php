<?php

use App\Models\User;
use App\Models\WeightEntry;
use App\Models\WeightGoal;
use App\Support\CalendarDay;

function activeGoals(User $user)
{
    return WeightGoal::query()->withoutGlobalScopes()->where('user_id', $user->id)->where('is_active', true)->get();
}

function withWeighing(float $kg, int $daysAgo = 0): User
{
    $user = User::factory()->create();
    WeightEntry::factory()->for($user)->create(['date' => CalendarDay::today()->subDays($daysAgo)->toDateString(), 'weight_kg' => $kg]);

    return $user;
}

it('creates a goal from the latest weighing', function () {
    $user = withWeighing(90.0, 3);

    $this->actingAs($user)->post(route('weight.goal.store'), ['target_weight_kg' => 80.0, 'target_date' => CalendarDay::today()->addDays(70)->toDateString()])
        ->assertSessionHasNoErrors()->assertRedirect();

    $goal = activeGoals($user)->sole();
    expect((float) $goal->start_weight_kg)->toBe(90.0)->and((float) $goal->target_weight_kg)->toBe(80.0)
        ->and($goal->start_date->toDateString())->toBe(CalendarDay::today()->toDateString());
});

it('replaces the active goal so that only one stays active', function () {
    $user = withWeighing(90.0);
    $this->actingAs($user);

    $this->post(route('weight.goal.store'), ['target_weight_kg' => 80.0])->assertSessionHasNoErrors();
    $this->post(route('weight.goal.store'), ['target_weight_kg' => 75.0])->assertSessionHasNoErrors();

    expect(activeGoals($user))->toHaveCount(1)->and((float) activeGoals($user)->first()->target_weight_kg)->toBe(75.0)
        ->and(WeightGoal::query()->withoutGlobalScopes()->where('user_id', $user->id)->count())->toBe(2);
});

it('refuses a goal when there is no weighing yet', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->post(route('weight.goal.store'), ['target_weight_kg' => 80.0])
        ->assertSessionHasErrors('target_weight_kg');

    expect(activeGoals($user))->toHaveCount(0);
});

it('refuses a target equal to the current weight', function () {
    $user = withWeighing(90.0);

    $this->actingAs($user)->post(route('weight.goal.store'), ['target_weight_kg' => 90.0])->assertSessionHasErrors('target_weight_kg');
    $this->actingAs($user)->post(route('weight.goal.store'), ['target_weight_kg' => 90.1])->assertSessionHasNoErrors();
});

it('enforces the goal bounds', function (array $overrides, string $field) {
    $user = withWeighing(90.0);
    $payload = array_merge(['target_weight_kg' => 80.0], $overrides);
    $payload = array_map(fn ($v) => match ($v) {
        '__today__' => CalendarDay::today()->toDateString(),
        '__far__' => CalendarDay::today()->addYears(5)->addDay()->toDateString(),
        default => $v,
    }, $payload);

    $this->actingAs($user)->post(route('weight.goal.store'), $payload)->assertSessionHasErrors($field);

    expect(activeGoals($user))->toHaveCount(0);
})->with([
    'below minimum' => [['target_weight_kg' => 19.9], 'target_weight_kg'],
    'above maximum' => [['target_weight_kg' => 400.1], 'target_weight_kg'],
    'two decimals' => [['target_weight_kg' => '80.55'], 'target_weight_kg'],
    'missing target' => [['target_weight_kg' => ''], 'target_weight_kg'],
    'date today' => [['target_date' => '__today__'], 'target_date'],
    'date in the past' => [['target_date' => '2020-01-01'], 'target_date'],
    'date too far' => [['target_date' => '__far__'], 'target_date'],
    'not a date' => [['target_date' => 'bientôt'], 'target_date'],
]);

it('accepts tomorrow and five years ahead as target dates', function (string $when) {
    $user = withWeighing(90.0);
    $date = $when === 'tomorrow' ? CalendarDay::today()->addDay() : CalendarDay::today()->addYears(5);

    $this->actingAs($user)->post(route('weight.goal.store'), ['target_weight_kg' => 80.0, 'target_date' => $date->toDateString()])
        ->assertSessionHasNoErrors();

    expect(activeGoals($user))->toHaveCount(1);
})->with(['tomorrow', 'five years']);

it('abandons the active goal without deleting it', function () {
    $user = withWeighing(90.0);
    $this->actingAs($user);
    $this->post(route('weight.goal.store'), ['target_weight_kg' => 80.0]);

    $this->delete(route('weight.goal.destroy'))->assertRedirect();

    expect(activeGoals($user))->toHaveCount(0)
        ->and(WeightGoal::query()->withoutGlobalScopes()->where('user_id', $user->id)->count())->toBe(1);
});

it('exposes the goal progress on the page and flips to achieved after a weighing', function () {
    $user = withWeighing(90.0, 5);
    $this->actingAs($user);
    $this->post(route('weight.goal.store'), ['target_weight_kg' => 80.0]);

    $this->get(route('weight.index'))->assertInertia(fn ($page) => $page
        ->where('goal.direction', 'loss')->where('goal.progress_percent', 0)->where('goal.achieved', false)
        ->where('goal.start_kg', 90)->where('goal.target_kg', 80));

    $this->post(route('weight.store'), ['date' => CalendarDay::today()->toDateString(), 'weight_kg' => 79.9])->assertRedirect();

    $this->get(route('weight.index'))->assertInertia(fn ($page) => $page
        ->where('goal.achieved', true)->where('goal.progress_percent', 100)->whereNot('goal.achieved_at', null));

    $entry = WeightEntry::query()->withoutGlobalScopes()->where('user_id', $user->id)->where('weight_kg', 79.9)->first();
    $this->delete(route('weight.destroy', $entry));

    $this->get(route('weight.index'))->assertInertia(fn ($page) => $page->where('goal.achieved', false)->where('goal.achieved_at', null));
});

it('has no goal on the page when none is active', function () {
    $this->actingAs(withWeighing(90.0))->get(route('weight.index'))->assertInertia(fn ($page) => $page->where('goal', null));
});

it('does not expose or touch another users goal', function () {
    $other = withWeighing(90.0);
    WeightGoal::factory()->for($other)->create(['is_active' => true]);
    $user = withWeighing(70.0);

    $this->actingAs($user)->get(route('weight.index'))->assertInertia(fn ($page) => $page->where('goal', null));
    $this->actingAs($user)->delete(route('weight.goal.destroy'))->assertRedirect();

    expect(activeGoals($other))->toHaveCount(1);
});

it('requires authentication for the goal routes', function () {
    $this->post(route('weight.goal.store'), [])->assertRedirect(route('login'));
    $this->delete(route('weight.goal.destroy'))->assertRedirect(route('login'));
});
