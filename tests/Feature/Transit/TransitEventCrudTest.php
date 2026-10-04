<?php

use App\Models\TransitEvent;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

function voidPayload(array $overrides = []): array
{
    return array_merge(['type' => 'void', 'occurred_at' => '2026-03-05T14:30'], $overrides);
}

function stoolPayload(array $overrides = []): array
{
    return array_merge(['type' => 'stool', 'occurred_at' => '2026-03-05T08:15', 'bristol' => 4], $overrides);
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

afterEach(fn () => Carbon::setTestNow());

it('creates a void with defaults and stores the exact UTC instant', function () {
    $this->post(route('transit.events.store'), voidPayload())
        ->assertRedirect(route('transit.show', '2026-03-05'));

    $event = TransitEvent::query()->sole();
    expect($event->user_id)->toBe($this->user->id)
        ->and($event->type)->toBe('void')
        ->and($event->urgency_level)->toBe(0)
        ->and($event->leak)->toBeFalse()
        ->and($event->asleep)->toBeFalse()
        ->and($event->bristol)->toBeNull()
        ->and(Carbon::parse(DB::table('transit_events')->value('occurred_at'))->utc()->toDateTimeString())
        ->toBe('2026-03-05 13:30:00');
});

it('stores the Paris wall clock across the spring DST jump', function () {
    $this->post(route('transit.events.store'), voidPayload(['occurred_at' => '2026-03-29T03:30']));

    expect(Carbon::parse(DB::table('transit_events')->value('occurred_at'))->utc()->toDateTimeString())
        ->toBe('2026-03-29 01:30:00');
});

it('creates a void with every field', function () {
    $this->post(route('transit.events.store'), voidPayload([
        'urgency_level' => 3, 'leak' => 1, 'asleep' => 1, 'comment' => 'Après le café',
    ]));

    expect(TransitEvent::query()->sole())
        ->urgency_level->toBe(3)
        ->leak->toBeTrue()
        ->asleep->toBeTrue()
        ->comment->toBe('Après le café');
});

it('pre-fills asleep from the night window when it is not sent', function () {
    $this->post(route('transit.events.store'), voidPayload(['occurred_at' => '2026-03-05T02:30']));
    $this->post(route('transit.events.store'), voidPayload(['occurred_at' => '2026-03-05T14:30']));

    $events = TransitEvent::query()->orderBy('id')->get();
    expect($events[0]->asleep)->toBeTrue()
        ->and($events[1]->asleep)->toBeFalse();
});

it('lets an explicit asleep value win over the night window', function () {
    $this->post(route('transit.events.store'), voidPayload(['occurred_at' => '2026-03-05T02:30', 'asleep' => 0]));
    $this->post(route('transit.events.store'), voidPayload(['occurred_at' => '2026-03-05T14:30', 'asleep' => 1]));

    $events = TransitEvent::query()->orderBy('id')->get();
    expect($events[0]->asleep)->toBeFalse()
        ->and($events[1]->asleep)->toBeTrue();
});

it('uses the users own night window for the pre-fill', function () {
    $this->user->forceFill(['night_starts_at' => '22:00:00', 'night_ends_at' => '06:00:00'])->save();

    $this->post(route('transit.events.store'), voidPayload(['occurred_at' => '2026-03-05T22:30']));

    expect(TransitEvent::query()->sole()->asleep)->toBeTrue();
});

it('creates a stool with defaults', function () {
    $this->post(route('transit.events.store'), stoolPayload())
        ->assertRedirect(route('transit.show', '2026-03-05'));

    expect(TransitEvent::query()->sole())
        ->type->toBe('stool')
        ->bristol->toBe(4)
        ->stool_urgent->toBeFalse()
        ->straining_or_pain->toBeFalse()
        ->blood->toBeFalse()
        ->urgency_level->toBeNull()
        ->asleep->toBeNull();
});

it('creates a stool with every flag', function () {
    $this->post(route('transit.events.store'), stoolPayload([
        'bristol' => 7, 'stool_urgent' => 1, 'straining_or_pain' => 1, 'blood' => 1,
    ]));

    expect(TransitEvent::query()->sole())
        ->bristol->toBe(7)
        ->stool_urgent->toBeTrue()
        ->straining_or_pain->toBeTrue()
        ->blood->toBeTrue();
});

it('treats empty strings as missing values', function () {
    $this->post(route('transit.events.store'), voidPayload(['urgency_level' => '', 'comment' => '', 'asleep' => '']))
        ->assertSessionHasNoErrors();

    expect(TransitEvent::query()->sole())
        ->urgency_level->toBe(0)
        ->comment->toBeNull();
});

it('rejects invalid input', function (Closure $payload, string $field) {
    $this->post(route('transit.events.store'), $payload())->assertSessionHasErrors($field);

    expect(TransitEvent::query()->count())->toBe(0);
})->with([
    'unknown type' => [fn () => voidPayload(['type' => 'other']), 'type'],
    'missing type' => [fn () => ['occurred_at' => '2026-03-05T14:30'], 'type'],
    'missing time' => [fn () => voidPayload(['occurred_at' => null]), 'occurred_at'],
    'time with a space' => [fn () => voidPayload(['occurred_at' => '2026-03-05 14:30']), 'occurred_at'],
    'impossible date' => [fn () => voidPayload(['occurred_at' => '2026-02-30T10:00']), 'occurred_at'],
    'void urgency above 4' => [fn () => voidPayload(['urgency_level' => 5]), 'urgency_level'],
    'void urgency below 0' => [fn () => voidPayload(['urgency_level' => -1]), 'urgency_level'],
    'void leak not boolean' => [fn () => voidPayload(['leak' => 'maybe']), 'leak'],
    'void with a bristol' => [fn () => voidPayload(['bristol' => 4]), 'bristol'],
    'void with a stool flag' => [fn () => voidPayload(['blood' => 1]), 'blood'],
    'stool without bristol' => [fn () => stoolPayload(['bristol' => null]), 'bristol'],
    'stool bristol 0' => [fn () => stoolPayload(['bristol' => 0]), 'bristol'],
    'stool bristol 8' => [fn () => stoolPayload(['bristol' => 8]), 'bristol'],
    'stool with leak' => [fn () => stoolPayload(['leak' => 1]), 'leak'],
    'stool with asleep' => [fn () => stoolPayload(['asleep' => 1]), 'asleep'],
    'stool with void urgency' => [fn () => stoolPayload(['urgency_level' => 2]), 'urgency_level'],
    'comment too long' => [fn () => voidPayload(['comment' => str_repeat('a', 1001)]), 'comment'],
]);

it('accepts a comment of exactly 1000 characters and stores HTML untouched', function () {
    $this->post(route('transit.events.store'), voidPayload(['comment' => str_repeat('a', 1000)]))
        ->assertSessionHasNoErrors();
    $this->post(route('transit.events.store'), voidPayload(['comment' => '<script>alert(1)</script>']))
        ->assertSessionHasNoErrors();

    expect(TransitEvent::query()->orderByDesc('id')->first()->comment)->toBe('<script>alert(1)</script>');
});

it('refuses a time more than five minutes in the future', function () {
    Carbon::setTestNow(Carbon::create(2026, 3, 5, 12, 0, 0, 'Europe/Paris'));

    $this->post(route('transit.events.store'), voidPayload(['occurred_at' => '2026-03-05T12:05']))
        ->assertSessionHasNoErrors();
    $this->post(route('transit.events.store'), voidPayload(['occurred_at' => '2026-03-05T12:06']))
        ->assertSessionHasErrors('occurred_at');

    expect(TransitEvent::query()->count())->toBe(1);
});

it('updates a void and redirects to its day', function () {
    $event = TransitEvent::factory()->for($this->user)->create();

    $this->put(route('transit.events.update', $event), [
        'occurred_at' => '2026-03-06T09:00', 'urgency_level' => 4, 'leak' => 1, 'asleep' => 0, 'comment' => 'Modifiée',
    ])->assertRedirect(route('transit.show', '2026-03-06'));

    expect($event->fresh())
        ->urgency_level->toBe(4)
        ->leak->toBeTrue()
        ->asleep->toBeFalse()
        ->comment->toBe('Modifiée')
        ->occurred_at->format('Y-m-d H:i')->toBe('2026-03-06 09:00');
});

it('keeps asleep untouched on update when it is not sent', function () {
    $event = TransitEvent::factory()->for($this->user)->asleep()->create();

    $this->put(route('transit.events.update', $event), ['occurred_at' => '2026-03-05T14:30', 'urgency_level' => 1]);

    expect($event->fresh()->asleep)->toBeTrue();
});

it('updates a stool', function () {
    $event = TransitEvent::factory()->for($this->user)->stool()->create();

    $this->put(route('transit.events.update', $event), [
        'occurred_at' => '2026-03-05T08:15', 'bristol' => 6, 'blood' => 1,
    ]);

    expect($event->fresh())->bristol->toBe(6)->blood->toBeTrue();
});

it('never lets the type change on update', function () {
    $event = TransitEvent::factory()->for($this->user)->create();

    $this->put(route('transit.events.update', $event), [
        'type' => 'stool', 'occurred_at' => '2026-03-05T14:30', 'bristol' => 4,
    ])->assertSessionHasErrors('type');

    expect($event->fresh()->type)->toBe('void');
});

it('rejects a stool field on a void update', function () {
    $event = TransitEvent::factory()->for($this->user)->create();

    $this->put(route('transit.events.update', $event), ['occurred_at' => '2026-03-05T14:30', 'bristol' => 4])
        ->assertSessionHasErrors('bristol');
});

it('deletes an event and redirects to its day', function () {
    $event = TransitEvent::factory()->for($this->user)->create(['occurred_at' => '2026-03-07 10:00:00']);

    $this->delete(route('transit.events.destroy', $event))
        ->assertRedirect(route('transit.show', '2026-03-07'));

    expect(TransitEvent::query()->count())->toBe(0);
});

it('hides other users events on update and delete', function () {
    $bobEvent = TransitEvent::factory()->for(User::factory())->create(['comment' => 'Secret']);

    $this->put(route('transit.events.update', $bobEvent), ['occurred_at' => '2026-03-05T14:30'])->assertNotFound();
    $this->delete(route('transit.events.destroy', $bobEvent))->assertNotFound();

    expect($bobEvent->fresh()->comment)->toBe('Secret');
});

it('treats a null type-specific field on update as not sent instead of failing', function (string $type, array $nulls) {
    $event = TransitEvent::factory()->for($this->user)->{$type}()->create();
    $before = $event->fresh()->only(array_keys($nulls));
    $base = $type === 'void'
        ? ['occurred_at' => '2026-03-05T14:30']
        : ['occurred_at' => '2026-03-05T08:15', 'bristol' => 5];

    $this->put(route('transit.events.update', $event), $base + $nulls)
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('transit.show', '2026-03-05'));

    expect($event->fresh()->only(array_keys($nulls)))->toBe($before);
})->with([
    'void' => ['void', ['urgency_level' => null, 'leak' => null, 'asleep' => null]],
    'stool' => ['stool', ['stool_urgent' => null, 'straining_or_pain' => null, 'blood' => null]],
]);
