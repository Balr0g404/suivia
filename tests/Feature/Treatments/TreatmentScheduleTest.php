<?php

use App\Models\Treatment;
use App\Services\TreatmentSchedule;
use Illuminate\Support\Carbon;

function on(string $date): Carbon
{
    return Carbon::createFromFormat('!Y-m-d', $date);
}

it('occurs every day of a daily treatment between its dates, end date included', function () {
    $treatment = Treatment::factory()->make(['starts_on' => '2026-03-02', 'ends_on' => '2026-03-04']);
    $schedule = new TreatmentSchedule;

    expect($schedule->occursOn($treatment, on('2026-03-01')))->toBeFalse()
        ->and($schedule->occursOn($treatment, on('2026-03-02')))->toBeTrue()
        ->and($schedule->occursOn($treatment, on('2026-03-04')))->toBeTrue()
        ->and($schedule->occursOn($treatment, on('2026-03-05')))->toBeFalse();
});

it('occurs on the chosen weekdays only', function () {
    $treatment = Treatment::factory()->weekdays([1, 3, 5])->make();
    $schedule = new TreatmentSchedule;

    // 2026-03-02 is a Monday.
    expect($schedule->occursOn($treatment, on('2026-03-02')))->toBeTrue()
        ->and($schedule->occursOn($treatment, on('2026-03-03')))->toBeFalse()
        ->and($schedule->occursOn($treatment, on('2026-03-04')))->toBeTrue()
        ->and($schedule->occursOn($treatment, on('2026-03-08')))->toBeFalse();
});

it('occurs every N days from its start', function () {
    $treatment = Treatment::factory()->make(['schedule' => 'interval', 'interval_days' => 3, 'starts_on' => '2026-03-01']);
    $schedule = new TreatmentSchedule;

    expect(collect(['01', '02', '03', '04', '05', '06', '07'])
        ->filter(fn ($day) => $schedule->occursOn($treatment, on("2026-03-$day")))
        ->values()->all())->toBe(['01', '04', '07']);
});

it('never occurs when paused or as needed', function () {
    $schedule = new TreatmentSchedule;

    expect($schedule->occursOn(Treatment::factory()->paused()->make(), on('2026-03-02')))->toBeFalse()
        ->and($schedule->occursOn(Treatment::factory()->make(['schedule' => 'as_needed']), on('2026-03-02')))->toBeFalse();
});

it('reads weekdays stored as text', function () {
    $treatment = Treatment::factory()->make(['schedule' => 'weekdays', 'weekdays' => ['1', '3', '5']]);

    expect((new TreatmentSchedule)->occursOn($treatment, on('2026-03-02')))->toBeTrue();
});
