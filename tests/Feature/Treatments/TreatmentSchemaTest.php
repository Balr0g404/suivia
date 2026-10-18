<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\TreatmentTime;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\QueryException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

it('stores a treatment with several times and keeps the owner', function () {
    $user = User::factory()->create();

    $treatment = Treatment::factory()->for($user)->create(['name' => 'Bilastine', 'dose' => '20 mg']);
    TreatmentTime::factory()->for($treatment)->create(['time' => '21:00']);
    TreatmentTime::factory()->for($treatment)->create(['time' => '08:00', 'dose' => '10 mg']);

    $fresh = Treatment::withoutGlobalScopes()->findOrFail($treatment->id);

    expect($fresh->user_id)->toBe($user->id)
        ->and($fresh->name)->toBe('Bilastine')
        ->and($fresh->schedule)->toBe('daily')
        ->and($fresh->paused)->toBeFalse()
        ->and($fresh->remind)->toBeTrue()
        ->and($fresh->reminder_delay_minutes)->toBe(0)
        ->and($fresh->times->pluck('time')->all())->toBe(['08:00', '21:00'])
        ->and($fresh->times->first()->dose)->toBe('10 mg');
});

it('casts weekdays to an array and dates to dates', function () {
    $treatment = Treatment::factory()->weekdays([1, 3, 5])->create();

    expect($treatment->fresh()->weekdays)->toBe([1, 3, 5])
        ->and($treatment->fresh()->schedule)->toBe('weekdays')
        ->and($treatment->fresh()->starts_on)->toBeInstanceOf(CarbonInterface::class);
});

it('cascades times and doses when the treatment is deleted', function () {
    $treatment = Treatment::factory()->create();
    $time = TreatmentTime::factory()->for($treatment)->create();
    TreatmentDose::factory()->for($treatment)->for($time, 'treatmentTime')->create();

    $treatment->delete();

    expect(DB::table('treatment_times')->count())->toBe(0)
        ->and(DB::table('treatment_doses')->count())->toBe(0);
});

it('refuses a second dose for the same time slot and instant', function () {
    $treatment = Treatment::factory()->create();
    $time = TreatmentTime::factory()->for($treatment)->create();
    $due = Carbon::parse('2026-03-05 21:00', 'Europe/Paris');

    TreatmentDose::factory()->for($treatment)->for($time, 'treatmentTime')->dueAt($due)->create();

    TreatmentDose::factory()->for($treatment)->for($time, 'treatmentTime')->dueAt($due)->create();
})->throws(QueryException::class);

it('refuses an unknown schedule or status', function () {
    expect(fn () => Treatment::factory()->create(['schedule' => 'whenever']))->toThrow(QueryException::class);
    expect(fn () => TreatmentDose::factory()->create(['status' => 'lost']))->toThrow(QueryException::class);
});

it('hides other users rows', function () {
    $mine = User::factory()->create();
    Treatment::factory()->for($mine)->create();
    Treatment::factory()->for(User::factory()->create())->create();
    TreatmentDose::factory()->for($mine)->create();

    Auth::login($mine);

    expect(Treatment::query()->count())->toBe(1)
        ->and(TreatmentDose::query()->count())->toBe(1);
});

it('makes a dose pending by default and offers taken and skipped states', function () {
    expect(TreatmentDose::factory()->create()->status)->toBe('pending')
        ->and(TreatmentDose::factory()->taken()->create()->taken_at)->not->toBeNull()
        ->and(TreatmentDose::factory()->skipped()->create()->status)->toBe('skipped')
        ->and(Treatment::factory()->paused()->create()->paused)->toBeTrue();
});
