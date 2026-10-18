<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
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
