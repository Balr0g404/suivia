<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\TreatmentSlot;
use App\Models\TreatmentTime;
use App\Models\User;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Carbon::setTestNow(Carbon::parse('2026-10-20 18:00', 'Europe/Paris'));
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

afterEach(fn () => Carbon::setTestNow());

function planned(User $user, string $name = 'Bilastine', string $time = '21:00', ?string $slotDose = null): Treatment
{
    $treatment = Treatment::factory()->for($user)->create(['name' => $name, 'dose' => '20 mg']);
    TreatmentTime::factory()->for($treatment)->create(['time' => $time, 'dose' => $slotDose]);

    return $treatment;
}

it('shows today s expected dose as pending, then overdue after its time', function () {
    planned($this->user);

    $this->get(route('treatments.show'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('treatments/index')
            ->where('date', '2026-10-20')
            ->where('doses.0.name', 'Bilastine')
            ->where('doses.0.dose', '20 mg')
            ->where('doses.0.time', '21:00')
            ->where('doses.0.status', 'pending')
            ->where('doses.0.overdue', false)
            ->where('summary', ['expected' => 1, 'taken' => 0, 'skipped' => 0, 'pending' => 1]));

    Carbon::setTestNow(Carbon::parse('2026-10-20 21:30', 'Europe/Paris'));

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page->where('doses.0.overdue', true));
});

it('prefers the dose of the time slot over the dose of the treatment', function () {
    planned($this->user, slotDose: '2 comprimés');

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page->where('doses.0.dose', '2 comprimés'));
});

it('orders the doses by time and counts each status', function () {
    Carbon::setTestNow(Carbon::parse('2026-10-20 07:00', 'Europe/Paris'));
    $evening = planned($this->user, 'Soir', '20:00');
    $morning = planned($this->user, 'Matin', '08:00');
    $this->get(route('treatments.show'));
    TreatmentDose::query()->where('treatment_id', $morning->id)->update(['status' => 'taken', 'taken_at' => now()]);

    $this->get(route('treatments.show'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('doses.0.name', 'Matin')
            ->where('doses.1.name', 'Soir')
            ->where('summary', ['expected' => 2, 'taken' => 1, 'skipped' => 0, 'pending' => 1]));
});

it('does not show other days doses nor other users doses', function () {
    planned($this->user);
    planned(User::factory()->create(), 'Secret');

    $this->get(route('treatments.show', '2026-10-19'))
        ->assertInertia(fn (Assert $page) => $page->where('doses', [])->where('prevDate', '2026-10-18')->where('nextDate', '2026-10-20'));

    $this->get(route('treatments.show'))
        ->assertInertia(fn (Assert $page) => $page->has('doses', 1)->where('doses.0.name', 'Bilastine'));
});

it('lists as needed treatments with the intakes noted that day', function () {
    $treatment = Treatment::factory()->for($this->user)->create(['name' => 'Paracétamol', 'schedule' => 'as_needed']);
    TreatmentDose::factory()->for($treatment)->taken()->create(['due_at' => null, 'taken_at' => Carbon::parse('2026-10-20 07:30', 'Europe/Paris')]);

    $this->get(route('treatments.show'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('asNeeded.0.name', 'Paracétamol')
            ->where('asNeeded.0.intakes.0.time', '07:30')
            ->where('summary.expected', 0));
});

it('does not generate doses for a past day', function () {
    planned($this->user);

    $this->get(route('treatments.show', '2026-10-10'))->assertOk();

    expect(TreatmentDose::query()->count())->toBe(0);
});

it('gives the dashboard the day summary', function () {
    planned($this->user);

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('treatments', ['expected' => 1, 'taken' => 0, 'skipped' => 0, 'pending' => 1]));
});

function slotId(User $user, string $name): int
{
    return (int) TreatmentSlot::withoutGlobalScopes()->where('user_id', $user->id)->where('name', $name)->value('id');
}

it('lists the slots of the user by time, and nobody else s', function () {
    TreatmentSlot::factory()->for($this->user)->create(['name' => 'Pause', 'time' => '16:00']);
    User::factory()->create();

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page
        ->where('slots', [
            ['id' => slotId($this->user, 'Matin'), 'name' => 'Matin', 'time' => '08:00'],
            ['id' => slotId($this->user, 'Midi'), 'name' => 'Midi', 'time' => '12:00'],
            ['id' => TreatmentSlot::withoutGlobalScopes()->where('name', 'Pause')->value('id'), 'name' => 'Pause', 'time' => '16:00'],
            ['id' => slotId($this->user, 'Soir'), 'name' => 'Soir', 'time' => '20:00'],
            ['id' => slotId($this->user, 'Coucher'), 'name' => 'Coucher', 'time' => '22:30'],
        ]));
});

it('gives each dose the slot of its time, or none once the slot is gone', function () {
    $treatment = planned($this->user);
    TreatmentTime::query()->where('treatment_id', $treatment->id)->update(['slot_id' => slotId($this->user, 'Soir')]);

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page->where('doses.0.slot_id', slotId($this->user, 'Soir')));

    TreatmentSlot::withoutGlobalScopes()->whereKey(slotId($this->user, 'Soir'))->delete();

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page->where('doses.0.slot_id', null));
});

it('counts the minutes of lateness of a pending dose only', function () {
    planned($this->user, 'Bilastine', '20:00');
    planned($this->user, 'Inexium', '22:00');
    $this->get(route('treatments.show'));

    Carbon::setTestNow(Carbon::parse('2026-10-20 20:30', 'Europe/Paris'));

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page
        ->where('doses.0.late_minutes', 30)
        ->where('doses.1.late_minutes', null));

    TreatmentDose::query()->whereHas('treatment', fn ($query) => $query->withoutGlobalScopes()->where('name', 'Bilastine'))->update(['status' => 'taken', 'taken_at' => now()]);

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page->where('doses.0.late_minutes', null));
});

it('works out when the next intake of a one-off treatment is allowed, past midnight', function () {
    $treatment = Treatment::factory()->for($this->user)->asNeeded(360)->create(['name' => 'Kétoprofène']);
    TreatmentDose::factory()->for($treatment)->taken()->create(['due_at' => null, 'taken_at' => Carbon::parse('2026-10-19 23:50', 'Europe/Paris')]);

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page
        ->where('asNeeded.0.min_interval_minutes', 360)
        ->where('asNeeded.0.last_taken_at', '2026-10-19T23:50:00+02:00')
        ->where('asNeeded.0.available_at', '2026-10-20T05:50:00+02:00')
        ->where('asNeeded.0.intakes', []));
});

it('starts the delay from the latest intake', function () {
    $treatment = Treatment::factory()->for($this->user)->asNeeded(120)->create();
    TreatmentDose::factory()->for($treatment)->taken()->create(['due_at' => null, 'taken_at' => Carbon::parse('2026-10-20 08:00', 'Europe/Paris')]);
    TreatmentDose::factory()->for($treatment)->taken()->create(['due_at' => null, 'taken_at' => Carbon::parse('2026-10-20 11:00', 'Europe/Paris')]);

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page
        ->where('asNeeded.0.last_taken_at', '2026-10-20T11:00:00+02:00')
        ->where('asNeeded.0.available_at', '2026-10-20T13:00:00+02:00'));
});

it('has no availability without a delay or without an intake', function () {
    Treatment::factory()->for($this->user)->asNeeded()->create(['name' => 'Libre']);
    Treatment::factory()->for($this->user)->asNeeded(60)->create(['name' => 'Limité']);

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page
        ->where('asNeeded.0.available_at', null)
        ->where('asNeeded.0.min_interval_minutes', null)
        ->where('asNeeded.1.min_interval_minutes', 60)
        ->where('asNeeded.1.last_taken_at', null)
        ->where('asNeeded.1.available_at', null));

});
