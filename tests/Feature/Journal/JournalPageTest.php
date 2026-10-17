<?php

use App\Models\FoodEntry;
use App\Models\User;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->user = User::factory()->create();
});

afterEach(fn () => Carbon::setTestNow());

it('redirects guests to the login page', function () {
    $this->get(route('journal.show', '2026-03-01'))->assertRedirect(route('login'));
});

it('renders the requested day with navigation dates', function () {
    FoodEntry::factory()->for($this->user)->create([
        'date' => '2026-03-01', 'quantity_g' => 150, 'kcal_per_100g' => 250,
    ]);

    $this->actingAs($this->user)
        ->get(route('journal.show', '2026-03-01'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('journal')
            ->where('date', '2026-03-01')
            ->where('prevDate', '2026-02-28')
            ->where('nextDate', '2026-03-02')
            ->where('totals.kcal', 375)
            ->where('budget.status', 'none')
            ->has('groups', 1));
});

it('defaults to today in Paris time', function () {
    // 00:30 on 2 March in Paris is still 1 March in UTC.
    Carbon::setTestNow(Carbon::create(2026, 3, 2, 0, 30, 0, 'Europe/Paris'));

    $this->actingAs($this->user)
        ->get(route('journal.show'))
        ->assertInertia(fn ($page) => $page->where('date', '2026-03-02')->where('today', '2026-03-02'));
});

it('renders an empty day', function () {
    $this->actingAs($this->user)
        ->get(route('journal.show', '2030-01-01'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('groups', 0)->where('totals.kcal', 0));
});

it('returns 404 for impossible or malformed dates', function (string $date) {
    $this->actingAs($this->user)->get('/journal/'.$date)->assertNotFound();
})->with(['2026-02-30', '2026-13-01', 'abc', '2026-3-1']);

it('never shows another users entries', function () {
    FoodEntry::factory()->for(User::factory())->create(['date' => '2026-03-01', 'name' => 'Secret']);

    $this->actingAs($this->user)
        ->get(route('journal.show', '2026-03-01'))
        ->assertInertia(fn ($page) => $page->has('groups', 0)->where('totals.entries_count', 0));
});

it('groups the day by meal in day order and keeps entries without a food', function () {
    foreach ([['autre', 'D'], ['dejeuner', 'B'], ['petit-dejeuner', 'A']] as [$meal, $name]) {
        FoodEntry::factory()->for($this->user)->create(['date' => '2026-03-01', 'meal' => $meal, 'name' => $name, 'food_id' => null]);
    }

    $this->actingAs($this->user)
        ->get(route('journal.show', '2026-03-01'))
        ->assertInertia(fn ($page) => $page
            ->where('groups.0.meal', 'petit-dejeuner')
            ->where('groups.0.label', 'Petit-déjeuner')
            ->where('groups.1.meal', 'dejeuner')
            ->where('groups.2.meal', 'autre')
            ->where('groups.2.entries.0.food_id', null)
            ->has('goals', 0));
});
