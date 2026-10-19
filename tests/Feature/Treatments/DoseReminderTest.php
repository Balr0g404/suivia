<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\TreatmentTime;
use App\Models\User;
use App\Notifications\DoseReminderNotification;
use App\Services\DoseReminders;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;

function due(string $at, array $treatment = [], array $dose = [], ?User $user = null): TreatmentDose
{
    $owner = $user ?? User::factory()->create();
    $planned = Treatment::factory()->for($owner)->create($treatment);

    return TreatmentDose::factory()->for($planned)->dueAt(Carbon::parse($at, 'Europe/Paris'))->create($dose);
}

beforeEach(function () {
    Notification::fake();
    Carbon::setTestNow(Carbon::parse('2026-10-20 21:00', 'Europe/Paris'));
});

afterEach(fn () => Carbon::setTestNow());

it('reminds a dose that is due and not taken, once', function () {
    $dose = due('2026-10-20 21:00');

    expect(app(DoseReminders::class)->send(now()))->toBe(1);

    Notification::assertSentTo($dose->user, DoseReminderNotification::class, fn ($n) => $n->dose->is($dose));
    expect($dose->fresh()->notified_at)->not->toBeNull()
        ->and($dose->fresh()->notified_at->format('H:i'))->toBe('21:00');
});

it('does not remind before the time', function () {
    due('2026-10-20 21:01');

    expect(app(DoseReminders::class)->send(now()))->toBe(0);
    Notification::assertNothingSent();
});

it('waits for the configured delay', function () {
    due('2026-10-20 21:00', ['reminder_delay_minutes' => 30]);

    expect(app(DoseReminders::class)->send(now()))->toBe(0);

    Carbon::setTestNow(Carbon::parse('2026-10-20 21:30', 'Europe/Paris'));

    expect(app(DoseReminders::class)->send(now()))->toBe(1);
});

it('does not repeat a reminder', function () {
    due('2026-10-20 21:00');
    $reminders = app(DoseReminders::class);

    $reminders->send(now());
    Carbon::setTestNow(Carbon::parse('2026-10-20 21:10', 'Europe/Paris'));

    expect($reminders->send(now()))->toBe(0);
    Notification::assertCount(1);
});

it('does not remind a dose that is taken or skipped', function () {
    due('2026-10-20 21:00', dose: ['status' => 'taken', 'taken_at' => now()]);
    due('2026-10-20 21:00', dose: ['status' => 'skipped']);

    expect(app(DoseReminders::class)->send(now()))->toBe(0);
});

it('does not remind when the treatment has no reminder, is paused or is over', function () {
    due('2026-10-20 21:00', ['remind' => false]);
    due('2026-10-20 21:00', ['paused' => true]);
    due('2026-10-20 21:00', ['starts_on' => '2026-09-01', 'ends_on' => '2026-10-19']);

    expect(app(DoseReminders::class)->send(now()))->toBe(0);
});

it('does not remind a dose without a planned time', function () {
    $dose = due('2026-10-20 21:00');
    $dose->update(['due_at' => null]);

    expect(app(DoseReminders::class)->send(now()))->toBe(0);
});

it('drops a reminder that is more than six hours late', function () {
    due('2026-10-20 14:00');

    expect(app(DoseReminders::class)->send(now()))->toBe(0);

    due('2026-10-20 15:30');

    expect(app(DoseReminders::class)->send(now()))->toBe(1);
});

it('reminds each person about their own doses only', function () {
    $mine = due('2026-10-20 21:00');
    $theirs = due('2026-10-20 21:00');

    expect(app(DoseReminders::class)->send(now()))->toBe(2);

    Notification::assertSentTo($mine->user, DoseReminderNotification::class, fn ($n) => $n->dose->is($mine));
    Notification::assertSentTo($theirs->user, DoseReminderNotification::class, fn ($n) => $n->dose->is($theirs));
    Notification::assertNotSentTo($mine->user, DoseReminderNotification::class, fn ($n) => $n->dose->is($theirs));
});

it('does not remind a dose that was taken just before the run', function () {
    $dose = due('2026-10-20 21:00');
    $dose->update(['status' => 'taken', 'taken_at' => now()]);

    expect(app(DoseReminders::class)->send(now()))->toBe(0);
    Notification::assertNothingSent();
});

it('keeps going when one notification fails, without sending it again', function () {
    $first = due('2026-10-20 21:00');
    $second = due('2026-10-20 21:00');
    Notification::shouldReceive('send')->andThrow(new RuntimeException('boom'));

    app(DoseReminders::class)->send(now());

    expect($first->fresh()->notified_at)->not->toBeNull()
        ->and($second->fresh()->notified_at)->not->toBeNull();
});

it('runs from the command and is scheduled every minute', function () {
    due('2026-10-20 21:00');

    $this->artisan('treatments:remind')->assertSuccessful();

    Notification::assertCount(1);

    $event = collect(app(Schedule::class)->events())->first(fn ($e) => str_contains($e->command, 'treatments:remind'));

    expect($event)->not->toBeNull()->and($event->expression)->toBe('* * * * *');
});

it('judges the end date on the local day of the dose, not the UTC day', function () {
    Carbon::setTestNow(Carbon::parse('2026-10-21 00:40', 'Europe/Paris'));
    due('2026-10-21 00:30', ['starts_on' => '2026-09-01', 'ends_on' => '2026-10-20']);

    expect(app(DoseReminders::class)->send(now()))->toBe(0);

    due('2026-10-21 00:30', ['starts_on' => '2026-09-01', 'ends_on' => '2026-10-21']);

    expect(app(DoseReminders::class)->send(now()))->toBe(1);
});

it('does not remind the accounts that are disabled', function () {
    $dose = due('2026-10-20 21:00');
    $dose->user->forceFill(['disabled_at' => now()])->save();

    expect(app(DoseReminders::class)->send(now()))->toBe(0);
});

it('does not remind the doses of an archived treatment', function () {
    $dose = due('2026-10-20 21:00');
    $dose->treatment->forceFill(['archived_at' => now()])->save();

    expect(app(DoseReminders::class)->send(now()))->toBe(0);
});

it('does not remind or prepare doses for a user who turned treatments off', function () {
    $user = User::factory()->create(['enabled_modules' => ['journal']]);
    $dose = due('2026-10-20 21:00', user: $user);

    expect(app(DoseReminders::class)->send(now()))->toBe(0);
    Notification::assertNothingSent();

    $treatment = Treatment::factory()->for($user)->create();
    TreatmentTime::factory()->for($treatment)->create(['time' => '21:00']);
    $this->artisan('treatments:generate')->assertSuccessful();

    expect(TreatmentDose::query()->withoutGlobalScopes()->where('treatment_id', $treatment->id)->count())->toBe(0);
});
