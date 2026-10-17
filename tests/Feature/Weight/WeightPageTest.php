<?php

use App\Models\User;
use App\Models\WeightEntry;
use App\Support\CalendarDay;

function pageWeigh(User $user, int $daysAgo, float $kg): void
{
    WeightEntry::factory()->for($user)->create([
        'date' => CalendarDay::today()->subDays($daysAgo)->toDateString(), 'weight_kg' => $kg,
    ]);
}

it('renders the page with the history, summary and BMI', function () {
    $user = User::factory()->create(['height_cm' => 175]);
    pageWeigh($user, 20, 80.0);
    pageWeigh($user, 13, 79.2);
    pageWeigh($user, 0, 78.0);

    $this->actingAs($user)
        ->get(route('weight.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('weight/index')
            ->where('period.key', '30')
            ->where('period.days', 30)
            ->where('latest.weight_kg', 78)
            ->where('latest.days_ago', 0)
            ->where('summary.count', 3)
            ->where('summary.change_kg', -2)
            ->has('series', 3)
            ->where('series.0.weight_kg', 80)
            ->has('entries', 3)
            ->where('entries.0.weight_kg', 78)
            ->where('entries.0.delta_kg', -1.2)
            ->where('entries.2.delta_kg', null)
            ->where('height_cm', 175)
            ->where('bmi.value', 25.5)
            ->where('bmi.category', 'overweight')
            ->where('bmi.label', 'Surpoids'));
});

it('shows no BMI without a height', function () {
    $user = User::factory()->create();
    pageWeigh($user, 1, 70.0);

    $this->actingAs($user)->get(route('weight.index'))
        ->assertInertia(fn ($page) => $page->where('height_cm', null)->where('bmi', null)->where('latest.weight_kg', 70));
});

it('has empty figures without any weighing', function () {
    $this->actingAs(User::factory()->create())->get(route('weight.index'))
        ->assertInertia(fn ($page) => $page
            ->where('latest', null)->where('bmi', null)->where('series', [])->where('entries', [])
            ->where('summary.count', 0)->where('summary.change_kg', null));
});

it('honours the requested period', function (string $period, int $days) {
    $this->actingAs(User::factory()->create())->get(route('weight.index', ['period' => $period]))
        ->assertInertia(fn ($page) => $page->where('period.key', $period)->where('period.days', $days));
})->with([['30', 30], ['90', 90]]);

it('limits the window but keeps the latest weighing overall', function () {
    $user = User::factory()->create();
    pageWeigh($user, 200, 90.0);
    pageWeigh($user, 100, 85.0);

    $this->actingAs($user)->get(route('weight.index'))
        ->assertInertia(fn ($page) => $page->where('latest.weight_kg', 85)->where('latest.days_ago', 100)
            ->where('summary.count', 0)->where('entries', []));

    $this->actingAs($user)->get(route('weight.index', ['period' => 'all']))
        ->assertInertia(fn ($page) => $page->where('summary.count', 2)->where('summary.change_kg', -5));
});

it('rejects an unknown period', function () {
    $this->actingAs(User::factory()->create())
        ->from(route('weight.index'))
        ->get(route('weight.index', ['period' => '15']))
        ->assertSessionHasErrors('period');
});

it('does not leak another users weighings', function () {
    pageWeigh(User::factory()->create(), 1, 50.0);

    $this->actingAs(User::factory()->create())->get(route('weight.index'))
        ->assertInertia(fn ($page) => $page->where('latest', null)->where('entries', []));
});

it('redirects guests and blocks unverified users', function () {
    $this->get(route('weight.index'))->assertRedirect(route('login'));
    $this->actingAs(User::factory()->unverified()->create())->get(route('weight.index'))
        ->assertRedirect(route('verification.notice'));
});
