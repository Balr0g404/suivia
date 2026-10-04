<?php

use App\Models\TransitEvent;
use App\Models\User;
use App\Services\TransitDay;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->service = new TransitDay;
});

function at(User $user, string $parisTime, array $attributes = [], string $state = 'void'): TransitEvent
{
    return TransitEvent::factory()->for($user)->{$state}()->create(array_merge(['occurred_at' => $parisTime], $attributes));
}

function names(array $day): array
{
    return array_column($day['events'], 'comment');
}

it('returns an empty day with a zero summary', function () {
    $day = $this->service->forDate($this->user, Carbon::parse('2026-03-05'));

    expect($day['events'])->toBe([])
        ->and($day['summary'])->toBe(['voids' => 0, 'nocturias' => 0, 'stools' => 0]);
});

it('uses Paris midnight boundaries', function () {
    at($this->user, '2026-03-04 23:59:00', ['comment' => 'previous day']);
    at($this->user, '2026-03-05 00:00:00', ['comment' => 'first minute']);
    at($this->user, '2026-03-05 00:30:00', ['comment' => 'after midnight']);
    at($this->user, '2026-03-05 23:59:00', ['comment' => 'last minute']);
    at($this->user, '2026-03-06 00:00:00', ['comment' => 'next day']);

    $day = $this->service->forDate($this->user, Carbon::parse('2026-03-05'));

    expect(names($day))->toBe(['first minute', 'after midnight', 'last minute']);
});

it('covers a 23 hour day when the clocks go forward', function () {
    at($this->user, '2026-03-28 23:30:00', ['comment' => 'before']);
    at($this->user, '2026-03-29 00:30:00', ['comment' => 'start']);
    at($this->user, '2026-03-29 23:30:00', ['comment' => 'end']);
    at($this->user, '2026-03-30 00:30:00', ['comment' => 'after']);

    expect(names($this->service->forDate($this->user, Carbon::parse('2026-03-29'))))->toBe(['start', 'end']);
});

it('covers a 25 hour day when the clocks go back', function () {
    at($this->user, '2026-10-24 23:30:00', ['comment' => 'before']);
    at($this->user, '2026-10-25 00:30:00', ['comment' => 'start']);
    at($this->user, Carbon::parse('2026-10-25 02:30:00+02:00'), ['comment' => 'first 02:30']);
    at($this->user, Carbon::parse('2026-10-25 02:30:00+01:00'), ['comment' => 'second 02:30']);
    at($this->user, '2026-10-25 23:30:00', ['comment' => 'end']);
    at($this->user, '2026-10-26 00:30:00', ['comment' => 'after']);

    expect(names($this->service->forDate($this->user, Carbon::parse('2026-10-25'))))
        ->toBe(['start', 'first 02:30', 'second 02:30', 'end']);
});

it('orders by time then id and serialises in Paris time', function () {
    at($this->user, '2026-03-05 14:30:00', ['comment' => 'late']);
    at($this->user, '2026-03-05 08:15:00', ['comment' => 'early', 'urgency_level' => 2, 'leak' => true]);

    $day = $this->service->forDate($this->user, Carbon::parse('2026-03-05'));

    expect(names($day))->toBe(['early', 'late'])
        ->and($day['events'][0])->toMatchArray([
            'type' => 'void', 'occurred_at' => '2026-03-05T08:15', 'time' => '08:15',
            'urgency_level' => 2, 'leak' => true, 'asleep' => false, 'bristol' => null,
        ]);
});

it('summarises voids, nocturias and stools', function () {
    at($this->user, '2026-03-05 02:00:00', [], 'asleep');
    at($this->user, '2026-03-05 09:00:00');
    at($this->user, '2026-03-05 10:00:00');
    at($this->user, '2026-03-05 11:00:00', [], 'stool');

    expect($this->service->forDate($this->user, Carbon::parse('2026-03-05'))['summary'])
        ->toBe(['voids' => 3, 'nocturias' => 1, 'stools' => 1]);
});

it('only includes that users events', function () {
    at($this->user, '2026-03-05 09:00:00', ['comment' => 'mine']);
    at(User::factory()->create(), '2026-03-05 09:00:00', ['comment' => 'not mine']);

    expect(names($this->service->forDate($this->user, Carbon::parse('2026-03-05'))))->toBe(['mine']);
});
