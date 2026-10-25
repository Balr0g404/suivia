<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\User;
use App\Notifications\IntakeAvailableNotification;
use App\Services\IntakeAvailability;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;

function intake(string $takenAt, array $treatment = [], ?Treatment $existing = null, ?User $user = null): TreatmentDose
{
    $planned = $existing ?? Treatment::factory()->for($user ?? User::factory()->create())->asNeeded(360)->create($treatment + ['name' => 'Kétoprofène']);

    return TreatmentDose::factory()->for($planned)->taken()->create(['due_at' => null, 'taken_at' => Carbon::parse($takenAt, 'Europe/Paris')]);
}

beforeEach(function () {
    Notification::fake();
    Carbon::setTestNow(Carbon::parse('2026-10-20 18:00', 'Europe/Paris'));
});

afterEach(fn () => Carbon::setTestNow());

it('says nothing before the delay is over', function () {
    intake('2026-10-20 12:01');

    expect(app(IntakeAvailability::class)->send(now()))->toBe(0);
    Notification::assertNothingSent();
});

it('notifies once when the delay is over', function () {
    $dose = intake('2026-10-20 12:00');

    expect(app(IntakeAvailability::class)->send(now()))->toBe(1);

    Notification::assertSentTo($dose->user, IntakeAvailableNotification::class, fn ($n) => $n->dose->is($dose));
    expect($dose->fresh()->notified_at)->not->toBeNull();

    Carbon::setTestNow(Carbon::parse('2026-10-20 18:05', 'Europe/Paris'));

    expect(app(IntakeAvailability::class)->send(now()))->toBe(0);
    Notification::assertCount(1);
});

it('only counts the latest intake of a treatment, at its own deadline', function () {
    $first = intake('2026-10-20 10:00');
    intake('2026-10-20 14:00', existing: $first->treatment);

    expect(app(IntakeAvailability::class)->send(now()))->toBe(0);
    Notification::assertNothingSent();

    Carbon::setTestNow(Carbon::parse('2026-10-20 20:00', 'Europe/Paris'));

    expect(app(IntakeAvailability::class)->send(now()))->toBe(1);
    expect($first->fresh()->notified_at)->toBeNull();
});

it('does not notify when the treatment asks for no reminder', function () {
    intake('2026-10-20 12:00', ['remind' => false]);

    expect(app(IntakeAvailability::class)->send(now()))->toBe(0);
});

it('does not notify without a delay, when paused or archived', function () {
    intake('2026-10-20 08:00', ['min_interval_minutes' => null]);
    intake('2026-10-20 08:00', ['paused' => true]);
    intake('2026-10-20 08:00', ['archived_at' => now()]);

    expect(app(IntakeAvailability::class)->send(now()))->toBe(0);
});

it('drops a notification that is more than six hours late', function () {
    intake('2026-10-20 05:00');

    expect(app(IntakeAvailability::class)->send(now()))->toBe(0);
});

it('does not notify the accounts that are disabled or that turned treatments off', function () {
    $off = User::factory()->create(['enabled_modules' => ['journal']]);
    $disabled = User::factory()->create(['disabled_at' => now()]);
    intake('2026-10-20 12:00', user: $off);
    intake('2026-10-20 12:00', user: $disabled);

    expect(app(IntakeAvailability::class)->send(now()))->toBe(0);
});

it('works past midnight: taken at 23:50 with a delay of 6 hours, notified from 05:50', function () {
    Carbon::setTestNow(Carbon::parse('2026-10-21 05:49', 'Europe/Paris'));
    $dose = intake('2026-10-20 23:50');

    expect(app(IntakeAvailability::class)->send(now()))->toBe(0);

    Carbon::setTestNow(Carbon::parse('2026-10-21 05:50', 'Europe/Paris'));

    expect(app(IntakeAvailability::class)->send(now()))->toBe(1);
    Notification::assertSentTo($dose->user, IntakeAvailableNotification::class);
});

it('ignores a planned dose and a skipped intake', function () {
    $treatment = Treatment::factory()->for(User::factory()->create())->asNeeded(60)->create();
    TreatmentDose::factory()->for($treatment)->skipped()->create(['due_at' => null]);
    TreatmentDose::factory()->for($treatment)->taken()->create(['due_at' => Carbon::parse('2026-10-20 08:00', 'Europe/Paris'), 'taken_at' => Carbon::parse('2026-10-20 08:00', 'Europe/Paris')]);

    expect(app(IntakeAvailability::class)->send(now()))->toBe(0);
});

it('names the medication, or hides it when the user asked to', function () {
    $dose = intake('2026-10-20 12:00');

    $named = (new IntakeAvailableNotification($dose))->toArray($dose->user);

    expect($named['kind'])->toBe('intake_available')
        ->and($named['title'])->toBe('Prise possible')
        ->and($named['message'])->toBe('Kétoprofène : prochaine prise possible')
        ->and($named['url'])->toBe(route('treatments.show'));

    $dose->user->forceFill(['hide_medication_names' => true])->save();

    expect((new IntakeAvailableNotification($dose))->toArray($dose->user->fresh())['message'])->toBe('Une prise est de nouveau possible');
});

it('runs from the reminder command', function () {
    intake('2026-10-20 12:00');

    $this->artisan('treatments:remind')->expectsOutputToContain('1 prise(s) de nouveau possible(s)')->assertSuccessful();

    Notification::assertCount(1);
});
