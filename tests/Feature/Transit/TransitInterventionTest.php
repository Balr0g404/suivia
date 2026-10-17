<?php

use App\Models\TransitIntervention;
use App\Models\User;
use App\Support\CalendarDay;

function interventionCount(User $user): int
{
    return TransitIntervention::query()->withoutGlobalScopes()->where('user_id', $user->id)->count();
}

function makeIntervention(User $user, string $start, ?string $end = null, string $name = 'Probiotique'): TransitIntervention
{
    return TransitIntervention::factory()->for($user)->create(['name' => $name, 'starts_on' => $start, 'ends_on' => $end]);
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->today = CalendarDay::today();
});

it('lists active interventions first, then planned, then ended, newest start first', function () {
    makeIntervention($this->user, $this->today->subDays(90)->toDateString(), $this->today->subDays(60)->toDateString(), 'Terminée');
    makeIntervention($this->user, $this->today->addDays(10)->toDateString(), null, 'Planifiée');
    makeIntervention($this->user, $this->today->subDays(30)->toDateString(), null, 'En cours ancienne');
    makeIntervention($this->user, $this->today->subDays(5)->toDateString(), $this->today->addDays(5)->toDateString(), 'En cours récente');
    makeIntervention($this->user, $this->today->subDays(40)->toDateString(), $this->today->toDateString(), 'Finit aujourd’hui');

    $this->actingAs($this->user)
        ->get(route('transit.interventions.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('transit/interventions')
            ->where('today', $this->today->toDateString())
            ->where('interventions.0.name', 'En cours récente')
            ->where('interventions.0.status', 'active')
            ->where('interventions.1.name', 'En cours ancienne')
            ->where('interventions.1.status', 'active')
            ->where('interventions.2.name', 'Finit aujourd’hui')
            ->where('interventions.2.status', 'active')
            ->where('interventions.3.name', 'Planifiée')
            ->where('interventions.3.status', 'planned')
            ->where('interventions.4.name', 'Terminée')
            ->where('interventions.4.status', 'ended'));
});

it('does not list another users interventions', function () {
    makeIntervention(User::factory()->create(), '2026-01-01');

    $this->actingAs($this->user)->get(route('transit.interventions.index'))
        ->assertInertia(fn ($page) => $page->has('interventions', 0));
});

it('creates an intervention', function () {
    $this->actingAs($this->user)
        ->post(route('transit.interventions.store'), [
            'name' => 'Neurostimulation tibiale', 'kind' => 'neurostimulation',
            'starts_on' => '2026-03-01', 'ends_on' => '2026-04-01', 'notes' => 'Séances le lundi',
        ])
        ->assertSessionHasNoErrors()->assertRedirect(route('transit.interventions.index'));

    $row = TransitIntervention::query()->withoutGlobalScopes()->where('user_id', $this->user->id)->sole();
    expect($row->name)->toBe('Neurostimulation tibiale')->and($row->kind)->toBe('neurostimulation')
        ->and($row->starts_on->toDateString())->toBe('2026-03-01')->and($row->ends_on->toDateString())->toBe('2026-04-01')
        ->and($row->notes)->toBe('Séances le lundi');
});

it('creates an open-ended intervention without notes', function () {
    $this->actingAs($this->user)
        ->post(route('transit.interventions.store'), ['name' => 'Probiotique', 'kind' => 'probiotic', 'starts_on' => '2026-03-01'])
        ->assertSessionHasNoErrors();

    $row = TransitIntervention::query()->withoutGlobalScopes()->where('user_id', $this->user->id)->sole();
    expect($row->ends_on)->toBeNull()->and($row->notes)->toBeNull();
});

it('accepts the exact bounds', function (array $overrides) {
    $payload = array_merge(['name' => str_repeat('a', 120), 'kind' => 'other', 'starts_on' => '2000-01-01'], $overrides);

    $this->actingAs($this->user)->post(route('transit.interventions.store'), $payload)->assertSessionHasNoErrors();

    expect(interventionCount($this->user))->toBe(1);
})->with([
    'name 120 characters and earliest date' => [[]],
    'same start and end day' => [['ends_on' => '2000-01-01']],
    'notes 1000 characters' => [['notes' => str_repeat('n', 1000)]],
]);

it('rejects invalid input', function (array $overrides, string $field) {
    $payload = array_merge(['name' => 'Probiotique', 'kind' => 'probiotic', 'starts_on' => '2026-03-01'], $overrides);
    $payload = array_map(fn ($v) => match ($v) {
        '__far__' => CalendarDay::today()->addYear()->addDay()->toDateString(),
        default => $v,
    }, $payload);

    $this->actingAs($this->user)->post(route('transit.interventions.store'), $payload)->assertSessionHasErrors($field);

    expect(interventionCount($this->user))->toBe(0);
})->with([
    'missing name' => [['name' => ''], 'name'],
    'unknown kind' => [['kind' => 'magie'], 'kind'],
    'missing start' => [['starts_on' => ''], 'starts_on'],
    'not a date' => [['starts_on' => 'bientôt'], 'starts_on'],
    'start before 2000' => [['starts_on' => '1999-12-31'], 'starts_on'],
    'start too far ahead' => [['starts_on' => '__far__'], 'starts_on'],
    'end before start' => [['ends_on' => '2026-02-28'], 'ends_on'],
    'end too far ahead' => [['ends_on' => '__far__'], 'ends_on'],
]);

it('rejects a name of 121 characters and notes of 1001', function () {
    $this->actingAs($this->user)->post(route('transit.interventions.store'), [
        'name' => str_repeat('a', 121), 'kind' => 'other', 'starts_on' => '2026-03-01', 'notes' => str_repeat('n', 1001),
    ])->assertSessionHasErrors(['name', 'notes']);
});

it('updates an intervention', function () {
    $row = makeIntervention($this->user, '2026-03-01');

    $this->actingAs($this->user)
        ->put(route('transit.interventions.update', $row), [
            'name' => 'Renommée', 'kind' => 'medication', 'starts_on' => '2026-03-02', 'ends_on' => '2026-03-20', 'notes' => 'ok',
        ])
        ->assertSessionHasNoErrors()->assertRedirect(route('transit.interventions.index'));

    $row->refresh();
    expect($row->name)->toBe('Renommée')->and($row->kind)->toBe('medication')
        ->and($row->ends_on->toDateString())->toBe('2026-03-20');
});

it('deletes an intervention', function () {
    $row = makeIntervention($this->user, '2026-03-01');

    $this->actingAs($this->user)->delete(route('transit.interventions.destroy', $row))
        ->assertRedirect(route('transit.interventions.index'));

    expect(interventionCount($this->user))->toBe(0);
});

it('ends an active intervention today', function () {
    $row = makeIntervention($this->user, $this->today->subDays(10)->toDateString());

    $this->actingAs($this->user)->post(route('transit.interventions.end', $row))
        ->assertSessionHasNoErrors()->assertRedirect(route('transit.interventions.index'));

    expect($row->fresh()->ends_on->toDateString())->toBe($this->today->toDateString());
});

it('ends an intervention that starts today', function () {
    $row = makeIntervention($this->user, $this->today->toDateString());

    $this->actingAs($this->user)->post(route('transit.interventions.end', $row))->assertSessionHasNoErrors();

    expect($row->fresh()->ends_on->toDateString())->toBe($this->today->toDateString());
});

it('refuses to end a planned or an already ended intervention', function () {
    $planned = makeIntervention($this->user, $this->today->addDays(3)->toDateString());
    $ended = makeIntervention($this->user, $this->today->subDays(20)->toDateString(), $this->today->subDays(5)->toDateString());

    $this->actingAs($this->user)->post(route('transit.interventions.end', $planned))->assertSessionHasErrors('ends_on');
    $this->actingAs($this->user)->post(route('transit.interventions.end', $ended))->assertSessionHasErrors('ends_on');

    expect($planned->fresh()->ends_on)->toBeNull()
        ->and($ended->fresh()->ends_on->toDateString())->toBe($this->today->subDays(5)->toDateString());
});

it('answers 404 for another users intervention on every write', function () {
    $other = makeIntervention(User::factory()->create(), '2026-03-01');
    $payload = ['name' => 'X', 'kind' => 'other', 'starts_on' => '2026-03-01'];

    $this->actingAs($this->user)->put(route('transit.interventions.update', $other), $payload)->assertNotFound();
    $this->actingAs($this->user)->delete(route('transit.interventions.destroy', $other))->assertNotFound();
    $this->actingAs($this->user)->post(route('transit.interventions.end', $other))->assertNotFound();

    expect($other->fresh()->name)->toBe('Probiotique');
});

it('requires authentication and verification', function () {
    $row = makeIntervention($this->user, '2026-03-01');

    $this->get(route('transit.interventions.index'))->assertRedirect(route('login'));
    $this->post(route('transit.interventions.store'), [])->assertRedirect(route('login'));
    $this->delete(route('transit.interventions.destroy', $row))->assertRedirect(route('login'));
    $this->actingAs(User::factory()->unverified()->create())->get(route('transit.interventions.index'))
        ->assertRedirect(route('verification.notice'));
});
