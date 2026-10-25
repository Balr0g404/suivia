<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\TreatmentSlot;
use App\Models\TreatmentTime;
use App\Models\User;
use App\Services\DoseGenerator;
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

it('ends a treatment now: the slots still to come today are dropped, what was taken stays', function () {
    $this->post(route('treatments.store'), treatmentPayload());
    $treatment = Treatment::query()->sole();

    $this->post(route('treatments.end', $treatment))->assertRedirect();

    expect($treatment->fresh()->ends_on->toDateString())->toBe('2026-10-20')
        ->and(TreatmentDose::query()->count())->toBe(0);
});

it('deleting a treatment archives it: it disappears but its taken doses stay in the history', function () {
    $this->post(route('treatments.store'), treatmentPayload());
    $treatment = Treatment::query()->sole();
    TreatmentDose::query()->orderBy('due_at')->first()->update(['status' => 'taken', 'taken_at' => now()]);

    $this->delete(route('treatments.destroy', $treatment))->assertRedirect(route('treatments.manage'));

    expect($treatment->fresh()->archived_at)->not->toBeNull()
        ->and(TreatmentDose::query()->pluck('status')->all())->toBe(['taken']);

    $this->get(route('treatments.manage'))->assertInertia(fn (Assert $page) => $page->has('treatments', 0));
    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page->where('doses.0.name', 'Bilastine')->where('doses.0.status', 'taken'));
});

it('does not touch an archived treatment any more', function () {
    $this->post(route('treatments.store'), treatmentPayload());
    $treatment = Treatment::query()->sole();
    $this->delete(route('treatments.destroy', $treatment));

    $this->put(route('treatments.update', $treatment), treatmentPayload())->assertNotFound();
    $this->post(route('treatments.pause', $treatment))->assertNotFound();
    $this->post(route('treatments.end', $treatment))->assertNotFound();
    $this->delete(route('treatments.destroy', $treatment))->assertNotFound();

    app(DoseGenerator::class)->resync($treatment->fresh()->load('times'));
    $this->artisan('treatments:generate');
    $this->get(route('dashboard'));

    expect(TreatmentDose::query()->count())->toBe(0);
});

it('does not list an archived as needed treatment', function () {
    $treatment = Treatment::factory()->for($this->user)->create(['schedule' => 'as_needed']);
    $this->delete(route('treatments.destroy', $treatment));

    $this->get(route('treatments.show'))->assertInertia(fn (Assert $page) => $page->where('asNeeded', []));
    $this->post(route('treatments.doses.store', $treatment))->assertNotFound();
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

it('accepts the weekdays as the form sends them, text, and plans the right days', function () {
    // 2026-10-20 is a Tuesday: ask for Tuesday and Thursday.
    $this->post(route('treatments.store'), treatmentPayload(['schedule' => 'weekdays', 'weekdays' => ['2', '4']]))->assertRedirect();

    $treatment = Treatment::query()->sole();

    expect($treatment->weekdays)->toBe([2, 4])
        ->and(TreatmentDose::query()->count())->toBe(2);
});

it('saves a treatment without reminder when the delay field is not sent', function () {
    $payload = treatmentPayload(['remind' => false]);
    unset($payload['reminder_delay_minutes']);

    $this->post(route('treatments.store'), $payload)->assertSessionHasNoErrors()->assertRedirect();

    expect(Treatment::query()->sole())->remind->toBeFalse()->reminder_delay_minutes->toBe(0);
});

it('does not ask for a time that has already gone by when the day is shown', function () {
    $this->post(route('treatments.store'), treatmentPayload(['times' => [['time' => '21:00', 'dose' => null]]]));
    TreatmentDose::query()->delete();
    Carbon::setTestNow(Carbon::parse('2026-10-20 22:00', 'Europe/Paris'));

    $this->put(route('treatments.update', Treatment::query()->sole()), treatmentPayload(['times' => [['time' => '08:00', 'dose' => null]]]));
    $this->get(route('dashboard'));
    $this->get(route('treatments.show'));

    expect(TreatmentDose::query()->get()->map(fn ($d) => $d->due_at->format('Y-m-d H:i'))->all())
        ->toBe(['2026-10-21 08:00', '2026-10-22 08:00']);
});

it('does not create doses for far future days when browsing', function () {
    $this->post(route('treatments.store'), treatmentPayload());
    TreatmentDose::query()->delete();

    $this->get(route('treatments.show', '2030-01-01'))->assertOk();

    expect(TreatmentDose::query()->count())->toBe(0);
});

it('keeps what was already taken today when a treatment is ended', function () {
    $this->post(route('treatments.store'), treatmentPayload(['times' => [['time' => '08:00', 'dose' => null], ['time' => '21:00', 'dose' => null]]]));
    TreatmentDose::query()->delete();
    $treatment = Treatment::query()->sole();
    app(DoseGenerator::class)->generate($treatment->load('times'), now(), 1);
    TreatmentDose::query()->whereTime('due_at', '<', '12:00')->update(['status' => 'taken', 'taken_at' => now()]);

    $this->post(route('treatments.end', $treatment))->assertRedirect();

    expect(TreatmentDose::query()->pluck('status')->all())->toBe(['taken']);
});

function userSlot(User $user, string $name): int
{
    return (int) TreatmentSlot::withoutGlobalScopes()->where('user_id', $user->id)->where('name', $name)->value('id');
}

it('stores the slot of each dose time', function () {
    $soir = userSlot($this->user, 'Soir');
    $coucher = userSlot($this->user, 'Coucher');

    $this->post(route('treatments.store'), treatmentPayload(['times' => [
        ['time' => '20:00', 'slot_id' => $soir],
        ['time' => '23:00', 'slot_id' => $coucher],
        ['time' => '13:00', 'slot_id' => null],
    ]]))->assertRedirect();

    expect(Treatment::query()->sole()->times->pluck('slot_id', 'time')->all())
        ->toBe(['13:00' => null, '20:00' => $soir, '23:00' => $coucher]);
});

it('refuses the slot of another user', function () {
    $foreign = userSlot(User::factory()->create(), 'Matin');

    $this->post(route('treatments.store'), treatmentPayload(['times' => [['time' => '08:00', 'slot_id' => $foreign]]]))
        ->assertSessionHasErrors('times.0.slot_id');
});

it('changes only the slot of a time that stays: same row, same history', function () {
    $this->post(route('treatments.store'), treatmentPayload(['times' => [['time' => '20:00', 'slot_id' => userSlot($this->user, 'Soir')]]]));
    $treatment = Treatment::query()->sole();
    $before = $treatment->times->sole()->id;
    $coucher = userSlot($this->user, 'Coucher');

    $this->put(route('treatments.update', $treatment), treatmentPayload(['times' => [['time' => '20:00', 'slot_id' => $coucher]]]))->assertRedirect();

    $time = $treatment->fresh()->times->sole();

    expect($time->id)->toBe($before)
        ->and($time->slot_id)->toBe($coucher);
});

it('stores a minimum interval on a one-off treatment', function () {
    $this->post(route('treatments.store'), treatmentPayload(['schedule' => 'as_needed', 'times' => [], 'min_interval_minutes' => 360]))->assertRedirect();

    expect(Treatment::query()->sole()->min_interval_minutes)->toBe(360);
});

it('refuses a minimum interval below 5 minutes or above 7 days', function (int $minutes) {
    $this->post(route('treatments.store'), treatmentPayload(['schedule' => 'as_needed', 'times' => [], 'min_interval_minutes' => $minutes]))
        ->assertSessionHasErrors('min_interval_minutes');
})->with([4, 10081]);

it('ignores the minimum interval on a planned treatment', function () {
    $this->post(route('treatments.store'), treatmentPayload(['min_interval_minutes' => 360]))->assertRedirect();

    expect(Treatment::query()->sole()->min_interval_minutes)->toBeNull();
});

it('clears the minimum interval when the field is left empty', function () {
    $this->post(route('treatments.store'), treatmentPayload(['schedule' => 'as_needed', 'times' => [], 'min_interval_minutes' => 360]));
    $treatment = Treatment::query()->sole();

    $this->put(route('treatments.update', $treatment), treatmentPayload(['schedule' => 'as_needed', 'times' => [], 'min_interval_minutes' => null]))->assertRedirect();

    expect($treatment->fresh()->min_interval_minutes)->toBeNull();
});

it('gives the management page the slots, the slot of each time and the interval', function () {
    $soir = userSlot($this->user, 'Soir');
    $treatment = Treatment::factory()->for($this->user)->create(['name' => 'Bilastine']);
    TreatmentTime::factory()->for($treatment)->create(['time' => '20:00', 'slot_id' => $soir]);
    Treatment::factory()->for($this->user)->asNeeded(180)->create(['name' => 'Kétoprofène']);

    $this->get(route('treatments.manage'))->assertInertia(fn (Assert $page) => $page
        ->has('slots', 4)
        ->where('slots.0', ['id' => userSlot($this->user, 'Matin'), 'name' => 'Matin', 'time' => '08:00'])
        ->where('slots.3.name', 'Coucher')
        ->where('treatments.0.times.0.slot_id', $soir)
        ->where('treatments.0.min_interval_minutes', null)
        ->where('treatments.1.min_interval_minutes', 180));
});
