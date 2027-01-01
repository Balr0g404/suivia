<?php

use App\Models\TransitEvent;
use App\Models\TransitExcludedDay;
use App\Models\TransitIntervention;
use App\Models\User;
use App\Support\CalendarDay;
use Illuminate\Support\Carbon;

function pageVoid(User $user, Carbon|string $at, array $state = []): void
{
    TransitEvent::factory()->for($user)->create(array_merge([
        'type' => 'void', 'occurred_at' => $at instanceof Carbon ? $at : Carbon::parse($at, 'Europe/Paris'),
        'urgency_level' => 0, 'leak' => false, 'asleep' => false,
        'bristol' => null, 'stool_urgent' => null, 'straining_or_pain' => null, 'blood' => null,
    ], $state));
}

it('renders the statistics page with the thirty day window by default', function () {
    $user = User::factory()->create();
    $today = CalendarDay::today();
    pageVoid($user, Carbon::parse($today->toDateString().' 09:00', 'Europe/Paris'));
    pageVoid($user, Carbon::parse($today->subDays(1)->toDateString().' 09:00', 'Europe/Paris'));

    $this->actingAs($user)->get(route('transit.stats'))->assertOk()->assertInertia(fn ($page) => $page
        ->component('transit/stats')
        ->where('period.key', '30')->where('period.days', 30)->where('period.to', $today->toDateString())
        ->where('summary.window_days', 30)->where('summary.tracked_days', 2)->where('summary.untracked_days', 28)
        ->where('summary.voids.total', 2)->where('summary.voids.avg', 1)
        ->has('series', 30)->where('series.29.tracked', true)->where('series.28.tracked', true)->where('series.0.tracked', false)
        ->where('before_days', 14)->where('selected', null)->where('comparison', null)
        ->where('interventions', [])->where('bands', []));
});

it('honours the requested period and a custom window', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->get(route('transit.stats', ['period' => '7']))
        ->assertInertia(fn ($page) => $page->where('period.days', 7)->has('series', 7));
    $this->actingAs($user)->get(route('transit.stats', ['period' => 'custom', 'from' => '2026-03-01', 'to' => '2026-03-10']))
        ->assertInertia(fn ($page) => $page->where('period.key', 'custom')->where('period.days', 10)->has('series', 10));
});

it('shows empty figures for a user without any event', function () {
    $this->actingAs(User::factory()->create())->get(route('transit.stats'))
        ->assertInertia(fn ($page) => $page->where('summary.tracked_days', 0)->where('summary.voids.avg', null)->where('summary.bristol_avg', null));
});

it('rejects invalid windows and unknown options with field errors', function (array $query, string $field) {
    $this->actingAs(User::factory()->create())->from(route('transit.stats'))
        ->get(route('transit.stats', $query))->assertSessionHasErrors($field);
})->with([
    'unknown period' => [['period' => '12m'], 'period'],
    'custom without dates' => [['period' => 'custom'], 'from'],
    'inverted' => [['period' => 'custom', 'from' => '2026-03-10', 'to' => '2026-03-01'], 'to'],
    'unknown before length' => [['before' => '10'], 'before'],
    'not a number intervention' => [['intervention' => 'abc'], 'intervention'],
]);

it('lists interventions and the ones overlapping the window as clipped bands', function () {
    $user = User::factory()->create();
    $today = CalendarDay::today();
    TransitIntervention::factory()->for($user)->create(['name' => 'En cours', 'starts_on' => $today->subDays(100)->toDateString(), 'ends_on' => null]);
    TransitIntervention::factory()->for($user)->create(['name' => 'Passée', 'starts_on' => $today->subDays(200)->toDateString(), 'ends_on' => $today->subDays(150)->toDateString()]);
    TransitIntervention::factory()->for($user)->create(['name' => 'Dans la fenêtre', 'starts_on' => $today->subDays(10)->toDateString(), 'ends_on' => $today->subDays(5)->toDateString()]);

    $this->actingAs($user)->get(route('transit.stats'))->assertInertia(fn ($page) => $page
        ->has('interventions', 3)
        ->has('bands', 2)
        ->where('bands.0.name', 'En cours')
        ->where('bands.0.from', $today->subDays(29)->toDateString())
        ->where('bands.0.to', $today->toDateString())
        ->where('bands.1.name', 'Dans la fenêtre')
        ->where('bands.1.from', $today->subDays(10)->toDateString())
        ->where('bands.1.to', $today->subDays(5)->toDateString()));
});

it('adds the comparison for a selected intervention', function () {
    $user = User::factory()->create();
    $today = CalendarDay::today();
    $row = TransitIntervention::factory()->for($user)->create(['name' => 'Probiotique', 'starts_on' => $today->subDays(10)->toDateString(), 'ends_on' => null]);
    pageVoid($user, Carbon::parse($today->subDays(12)->toDateString().' 09:00', 'Europe/Paris'));

    $this->actingAs($user)->get(route('transit.stats', ['intervention' => $row->id, 'before' => 7]))
        ->assertInertia(fn ($page) => $page
            ->where('selected', $row->id)->where('before_days', 7)
            ->where('comparison.intervention.name', 'Probiotique')
            ->where('comparison.windows.before.summary.voids.total', 1)
            ->where('comparison.windows.during.to', $today->toDateString())
            ->where('comparison.windows.after', null));
});

it('refuses another users intervention', function () {
    $other = TransitIntervention::factory()->for(User::factory()->create())->create();

    $this->actingAs(User::factory()->create())->from(route('transit.stats'))
        ->get(route('transit.stats', ['intervention' => $other->id]))->assertSessionHasErrors('intervention');
});

it('does not leak another users events', function () {
    pageVoid(User::factory()->create(), Carbon::now('Europe/Paris'));

    $this->actingAs(User::factory()->create())->get(route('transit.stats'))
        ->assertInertia(fn ($page) => $page->where('summary.tracked_days', 0));
});

it('redirects guests and blocks unverified users', function () {
    $this->get(route('transit.stats'))->assertRedirect(route('login'));
    $this->actingAs(User::factory()->unverified()->create())->get(route('transit.stats'))
        ->assertRedirect(route('verification.notice'));
});

it('reports the excluded days, even when nothing else is left', function () {
    $user = User::factory()->create();
    $today = CalendarDay::today()->toDateString();
    pageVoid($user, Carbon::parse($today.' 09:00', 'Europe/Paris'));
    TransitExcludedDay::factory()->for($user)->create(['date' => $today]);

    $this->actingAs($user)->get(route('transit.stats'))->assertInertia(fn ($page) => $page
        ->where('summary.tracked_days', 0)->where('summary.excluded_days', 1)->where('summary.untracked_days', 29)
        ->where('series.29.excluded', true)->where('series.28.excluded', false));
});
