<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\TreatmentTime;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

function treatmentPayload(array $overrides = []): array
{
    return array_merge([
        'name' => 'Bilastine',
        'dose' => '20 mg',
        'notes' => null,
        'schedule' => 'daily',
        'starts_on' => '2026-10-01',
        'ends_on' => null,
        'remind' => true,
        'reminder_delay_minutes' => 0,
        'times' => [['time' => '21:00', 'dose' => null]],
    ], $overrides);
}

beforeEach(function () {
    Carbon::setTestNow(Carbon::parse('2026-10-20 10:00', 'Europe/Paris'));
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

afterEach(fn () => Carbon::setTestNow());

it('creates a treatment with its time and the expected doses', function () {
    $this->post(route('treatments.store'), treatmentPayload())
        ->assertRedirect(route('treatments.manage'));

    $treatment = Treatment::query()->sole();

    expect($treatment->user_id)->toBe($this->user->id)
        ->and($treatment->name)->toBe('Bilastine')
        ->and($treatment->times->pluck('time')->all())->toBe(['21:00'])
        ->and(TreatmentDose::query()->count())->toBe(3);
});

it('lists the treatments on the management page', function () {
    $this->post(route('treatments.store'), treatmentPayload());

    $this->get(route('treatments.manage'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('treatments/manage')
            ->has('treatments', 1)
            ->where('treatments.0.name', 'Bilastine')
            ->where('treatments.0.times.0.time', '21:00')
            ->where('treatments.0.status', 'active'));
});

it('rebuilds the future doses when a time changes and keeps the history', function () {
    $this->post(route('treatments.store'), treatmentPayload());
    $treatment = Treatment::query()->sole();
    TreatmentDose::query()->update(['status' => 'taken', 'taken_at' => now()]);

    $this->put(route('treatments.update', $treatment), treatmentPayload(['times' => [['time' => '22:30', 'dose' => null]]]))
        ->assertRedirect(route('treatments.manage'));

    expect($treatment->fresh()->times->pluck('time')->all())->toBe(['22:30'])
        ->and(TreatmentDose::query()->where('status', 'taken')->count())->toBe(3)
        ->and(TreatmentDose::query()->where('status', 'pending')->count())->toBe(3);
});

it('stores a weekly treatment with its weekdays and a per time dose', function () {
    $this->post(route('treatments.store'), treatmentPayload([
        'schedule' => 'weekdays',
        'weekdays' => [1, 3, 5],
        'times' => [['time' => '08:00', 'dose' => '1 comprimé'], ['time' => '20:00', 'dose' => '2 comprimés']],
    ]))->assertRedirect();

    $treatment = Treatment::query()->sole();

    expect($treatment->weekdays)->toBe([1, 3, 5])
        ->and($treatment->times->pluck('dose', 'time')->all())->toBe(['08:00' => '1 comprimé', '20:00' => '2 comprimés']);
});

it('stores an as needed treatment without times or doses', function () {
    $this->post(route('treatments.store'), treatmentPayload(['schedule' => 'as_needed', 'times' => []]))->assertRedirect();

    expect(Treatment::query()->sole()->times)->toHaveCount(0)
        ->and(TreatmentDose::query()->count())->toBe(0);
});

it('validates the payload', function (array $overrides, string $field) {
    $this->post(route('treatments.store'), treatmentPayload($overrides))->assertSessionHasErrors($field);

    expect(Treatment::query()->count())->toBe(0);
})->with([
    'no name' => [['name' => ''], 'name'],
    'no time on a daily treatment' => [['times' => []], 'times'],
    'duplicate time' => [['times' => [['time' => '21:00'], ['time' => '21:00']]], 'times.1.time'],
    'bad time' => [['times' => [['time' => '25:00']]], 'times.0.time'],
    'weekdays missing' => [['schedule' => 'weekdays'], 'weekdays'],
    'weekday out of range' => [['schedule' => 'weekdays', 'weekdays' => [8]], 'weekdays.0'],
    'interval missing' => [['schedule' => 'interval'], 'interval_days'],
    'end before start' => [['ends_on' => '2026-09-01'], 'ends_on'],
    'times on an as needed treatment' => [['schedule' => 'as_needed'], 'times'],
    'delay too long' => [['reminder_delay_minutes' => 721], 'reminder_delay_minutes'],
    'unknown schedule' => [['schedule' => 'sometimes'], 'schedule'],
]);

it('pauses and resumes a treatment, dropping then restoring future doses', function () {
    $this->post(route('treatments.store'), treatmentPayload());
    $treatment = Treatment::query()->sole();

    $this->post(route('treatments.pause', $treatment))->assertRedirect();

    expect($treatment->fresh()->paused)->toBeTrue()
        ->and(TreatmentDose::query()->count())->toBe(0);

    $this->post(route('treatments.pause', $treatment))->assertRedirect();

    expect($treatment->fresh()->paused)->toBeFalse()
        ->and(TreatmentDose::query()->count())->toBe(3);
});

it('ends a treatment today and drops the doses to come', function () {
    $this->post(route('treatments.store'), treatmentPayload());
    $treatment = Treatment::query()->sole();

    $this->post(route('treatments.end', $treatment))->assertRedirect();

    expect($treatment->fresh()->ends_on->toDateString())->toBe('2026-10-20')
        ->and(TreatmentDose::query()->count())->toBe(1);
});

it('deletes a treatment with its times and doses', function () {
    $this->post(route('treatments.store'), treatmentPayload());

    $this->delete(route('treatments.destroy', Treatment::query()->sole()))->assertRedirect(route('treatments.manage'));

    expect(DB::table('treatments')->count())->toBe(0)
        ->and(DB::table('treatment_times')->count())->toBe(0)
        ->and(DB::table('treatment_doses')->count())->toBe(0);
});

it('does not let one user touch another one s treatment', function () {
    $other = Treatment::factory()->for(User::factory()->create())->create();
    TreatmentTime::factory()->for($other)->create();

    $this->put(route('treatments.update', $other), treatmentPayload())->assertNotFound();
    $this->delete(route('treatments.destroy', $other))->assertNotFound();
    $this->post(route('treatments.pause', $other))->assertNotFound();
    $this->post(route('treatments.end', $other))->assertNotFound();

    expect(DB::table('treatments')->count())->toBe(1);
});

it('sends guests to the login page', function () {
    auth()->logout();

    $this->get(route('treatments.manage'))->assertRedirect(route('login'));
    $this->post(route('treatments.store'), treatmentPayload())->assertRedirect(route('login'));
});
