<?php

use App\Models\User;
use App\Models\WeightEntry;
use App\Models\WeightGoal;
use App\Services\Weight\WeightGoalService;
use App\Support\CalendarDay;

function goalFor(User $user, float $start, float $target, ?string $targetDate = null, bool $active = true): WeightGoal
{
    return WeightGoal::factory()->for($user)->create([
        'start_weight_kg' => $start, 'target_weight_kg' => $target, 'target_date' => $targetDate,
        'start_date' => CalendarDay::today()->subDays(30)->toDateString(), 'is_active' => $active, 'achieved_at' => null,
    ]);
}

function progressOf(WeightGoal $goal, ?float $current): array
{
    return (new WeightGoalService)->progress($goal, $current, CalendarDay::today());
}

it('computes the progress of a weight-loss goal', function () {
    $user = User::factory()->create();
    $progress = progressOf(goalFor($user, 90.0, 80.0), 85.0);

    expect($progress)->toMatchArray([
        'direction' => 'loss', 'start_kg' => 90.0, 'target_kg' => 80.0, 'current_kg' => 85.0,
        'progress_percent' => 50, 'remaining_kg' => 5.0, 'achieved' => false,
    ]);
});

it('computes the progress of a weight-gain goal', function () {
    $progress = progressOf(goalFor(User::factory()->create(), 60.0, 70.0), 63.0);

    expect($progress)->toMatchArray([
        'direction' => 'gain', 'progress_percent' => 30, 'remaining_kg' => 7.0, 'achieved' => false,
    ]);
});

it('clamps the progress between 0 and 100 and flags an overshoot as achieved', function () {
    $goal = goalFor(User::factory()->create(), 90.0, 80.0);

    expect(progressOf($goal, 95.0))->toMatchArray(['progress_percent' => 0, 'achieved' => false, 'remaining_kg' => 15.0])
        ->and(progressOf($goal, 80.0))->toMatchArray(['progress_percent' => 100, 'achieved' => true, 'remaining_kg' => 0.0])
        ->and(progressOf($goal, 78.0))->toMatchArray(['progress_percent' => 100, 'achieved' => true, 'remaining_kg' => 0.0]);
});

it('flags a gain goal as achieved at or above the target', function () {
    $goal = goalFor(User::factory()->create(), 60.0, 70.0);

    expect(progressOf($goal, 70.0)['achieved'])->toBeTrue()->and(progressOf($goal, 69.9)['achieved'])->toBeFalse();
});

it('uses the start weight when there is no current weighing', function () {
    $progress = progressOf(goalFor(User::factory()->create(), 90.0, 80.0), null);

    expect($progress['current_kg'])->toBe(90.0)->and($progress['progress_percent'])->toBe(0);
});

it('computes the required weekly pace from the days left', function () {
    $goal = goalFor(User::factory()->create(), 90.0, 80.0, CalendarDay::today()->addDays(35)->toDateString());

    $progress = progressOf($goal, 85.0);

    expect($progress['days_left'])->toBe(35)->and($progress['required_pace_kg_per_week'])->toBe(1.0)->and($progress['overdue'])->toBeFalse();
});

it('has no pace without a target date, once achieved, or when overdue', function () {
    $user = User::factory()->create();

    expect(progressOf(goalFor($user, 90.0, 80.0), 85.0))->toMatchArray(['days_left' => null, 'required_pace_kg_per_week' => null, 'overdue' => false]);

    $dated = goalFor(User::factory()->create(), 90.0, 80.0, CalendarDay::today()->addDays(10)->toDateString());
    expect(progressOf($dated, 79.0)['required_pace_kg_per_week'])->toBeNull();

    $overdue = goalFor(User::factory()->create(), 90.0, 80.0, CalendarDay::today()->toDateString());
    expect(progressOf($overdue, 85.0))->toMatchArray(['days_left' => 0, 'required_pace_kg_per_week' => null, 'overdue' => true]);
});

it('creates a goal and deactivates the previous active one', function () {
    $user = User::factory()->create();
    $service = new WeightGoalService;
    $first = $service->create($user, 80.0, null, 90.0);
    $second = $service->create($user, 75.0, null, 88.0);

    expect($first->fresh()->is_active)->toBeFalse()
        ->and($second->is_active)->toBeTrue()
        ->and($second->start_date->toDateString())->toBe(CalendarDay::today()->toDateString())
        ->and(WeightGoal::query()->withoutGlobalScopes()->where('user_id', $user->id)->where('is_active', true)->count())->toBe(1)
        ->and($service->active($user)->id)->toBe($second->id);
});

it('deactivates the active goal without deleting it', function () {
    $user = User::factory()->create();
    $service = new WeightGoalService;
    $goal = $service->create($user, 80.0, null, 90.0);

    $service->deactivate($user);

    expect($service->active($user))->toBeNull()->and($goal->fresh()->is_active)->toBeFalse();
});

it('sets achieved_at when the target is reached and clears it when undone', function () {
    $user = User::factory()->create();
    $service = new WeightGoalService;
    $goal = goalFor($user, 90.0, 80.0);
    WeightEntry::factory()->for($user)->create(['date' => CalendarDay::today()->subDays(2)->toDateString(), 'weight_kg' => 85.0]);

    $service->syncAchievement($user);
    expect($goal->fresh()->achieved_at)->toBeNull();

    $reaching = WeightEntry::factory()->for($user)->create(['date' => CalendarDay::today()->toDateString(), 'weight_kg' => 79.5]);
    $service->syncAchievement($user);
    expect($goal->fresh()->achieved_at)->not->toBeNull();

    $reaching->delete();
    $service->syncAchievement($user);
    expect($goal->fresh()->achieved_at)->toBeNull();
});

it('does nothing without an active goal or without weighings', function () {
    $service = new WeightGoalService;

    $service->syncAchievement(User::factory()->create());
    $user = User::factory()->create();
    $goal = goalFor($user, 90.0, 80.0);
    $service->syncAchievement($user);

    expect($goal->fresh()->achieved_at)->toBeNull();
});
