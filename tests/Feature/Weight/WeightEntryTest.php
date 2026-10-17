<?php

use App\Models\User;
use App\Models\WeightEntry;
use App\Support\CalendarDay;

function weightCount(User $user): int
{
    return WeightEntry::query()->withoutGlobalScopes()->where('user_id', $user->id)->count();
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->today = CalendarDay::today()->toDateString();
});

it('records a weighing', function () {
    $this->actingAs($this->user)
        ->post(route('weight.store'), ['date' => $this->today, 'weight_kg' => 72.4])
        ->assertRedirect();

    $entry = WeightEntry::query()->withoutGlobalScopes()->where('user_id', $this->user->id)->sole();
    expect((float) $entry->weight_kg)->toBe(72.4)->and($entry->date->toDateString())->toBe($this->today);
});

it('replaces the weight of an existing day', function () {
    $this->actingAs($this->user);
    $this->post(route('weight.store'), ['date' => $this->today, 'weight_kg' => 72.4])->assertRedirect();
    $this->post(route('weight.store'), ['date' => $this->today, 'weight_kg' => 71.9])->assertRedirect();

    expect(weightCount($this->user))->toBe(1)
        ->and((float) WeightEntry::query()->withoutGlobalScopes()->where('user_id', $this->user->id)->value('weight_kg'))->toBe(71.9);
});

it('does not touch another users weighing of the same day', function () {
    $other = User::factory()->create();
    WeightEntry::factory()->for($other)->create(['date' => $this->today, 'weight_kg' => 60.0]);

    $this->actingAs($this->user)->post(route('weight.store'), ['date' => $this->today, 'weight_kg' => 80.0])->assertRedirect();

    expect((float) WeightEntry::query()->withoutGlobalScopes()->where('user_id', $other->id)->value('weight_kg'))->toBe(60.0)
        ->and(weightCount($this->user))->toBe(1);
});

it('accepts the exact bounds', function (float $kg, string $date) {
    $date = (new DateTimeImmutable($date))->format('Y-m-d');

    $this->actingAs($this->user)->post(route('weight.store'), ['date' => $date, 'weight_kg' => $kg])
        ->assertSessionHasNoErrors();

    expect(weightCount($this->user))->toBe(1);
})->with([
    'minimum weight' => [20.0, 'today'],
    'maximum weight' => [400.0, 'today'],
    'earliest date' => [70.0, '2000-01-01'],
    'today' => [70.0, 'today'],
]);

it('rejects invalid input', function (array $overrides, string $field) {
    $payload = array_merge(['date' => CalendarDay::today()->toDateString(), 'weight_kg' => 70.0], $overrides);

    $this->actingAs($this->user)->post(route('weight.store'), $payload)->assertSessionHasErrors($field);

    expect(weightCount($this->user))->toBe(0);
})->with([
    'below minimum' => [['weight_kg' => 19.9], 'weight_kg'],
    'above maximum' => [['weight_kg' => 400.1], 'weight_kg'],
    'two decimals' => [['weight_kg' => '70.55'], 'weight_kg'],
    'text' => [['weight_kg' => 'lourd'], 'weight_kg'],
    'missing weight' => [['weight_kg' => ''], 'weight_kg'],
    'missing date' => [['date' => ''], 'date'],
    'not a date' => [['date' => 'hier'], 'date'],
    'before 2000' => [['date' => '1999-12-31'], 'date'],
]);

it('rejects a weighing dated tomorrow', function () {
    $this->actingAs($this->user)
        ->post(route('weight.store'), ['date' => CalendarDay::today()->addDay()->toDateString(), 'weight_kg' => 70.0])
        ->assertSessionHasErrors('date');
});

it('deletes a weighing', function () {
    $entry = WeightEntry::factory()->for($this->user)->create(['date' => $this->today]);

    $this->actingAs($this->user)->delete(route('weight.destroy', $entry))->assertRedirect();

    expect(weightCount($this->user))->toBe(0);
});

it('answers 404 for another users weighing and leaves it untouched', function () {
    $other = User::factory()->create();
    $entry = WeightEntry::factory()->for($other)->create();

    $this->actingAs($this->user)->delete(route('weight.destroy', $entry))->assertNotFound();

    expect(weightCount($other))->toBe(1);
});

it('requires authentication and verification for every write', function () {
    $entry = WeightEntry::factory()->create();

    $this->post(route('weight.store'), [])->assertRedirect(route('login'));
    $this->delete(route('weight.destroy', $entry))->assertRedirect(route('login'));
    $this->actingAs(User::factory()->unverified()->create())->post(route('weight.store'), [])
        ->assertRedirect(route('verification.notice'));
});
