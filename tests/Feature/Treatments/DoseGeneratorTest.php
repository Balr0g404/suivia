<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\TreatmentTime;
use App\Services\DoseGenerator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

function bilastine(array $overrides = [], string $time = '21:00'): Treatment
{
    $treatment = Treatment::factory()->create($overrides + ['name' => 'Bilastine']);
    TreatmentTime::factory()->for($treatment)->create(['time' => $time]);

    return $treatment;
}

function dueTimes(): array
{
    return DB::table('treatment_doses')->orderBy('due_at')->pluck('due_at')
        ->map(fn ($value) => Carbon::parse($value, 'UTC')->setTimezone('Europe/Paris')->format('Y-m-d H:i'))->all();
}

afterEach(fn () => Carbon::setTestNow());

it('creates the expected doses at the local time, in UTC', function () {
    $treatment = bilastine();

    $created = app(DoseGenerator::class)->generate($treatment, Carbon::parse('2026-10-20', 'Europe/Paris'), 3);

    expect($created)->toBe(3)
        ->and(dueTimes())->toBe(['2026-10-20 21:00', '2026-10-21 21:00', '2026-10-22 21:00'])
        ->and(DB::table('treatment_doses')->orderBy('due_at')->value('due_at'))->toStartWith('2026-10-20 19:00:00')
        ->and(TreatmentDose::query()->withoutGlobalScopes()->first()->user_id)->toBe($treatment->user_id);
});

it('does not duplicate doses when run twice', function () {
    $treatment = bilastine();
    $generator = app(DoseGenerator::class);

    $generator->generate($treatment, Carbon::parse('2026-10-20', 'Europe/Paris'), 3);

    expect($generator->generate($treatment, Carbon::parse('2026-10-20', 'Europe/Paris'), 3))->toBe(0)
        ->and(DB::table('treatment_doses')->count())->toBe(3);
});

it('keeps the local time across the daylight saving changes, once', function () {
    $spring = bilastine();
    app(DoseGenerator::class)->generate($spring, Carbon::parse('2026-03-28', 'Europe/Paris'), 3);

    expect(dueTimes())->toBe(['2026-03-28 21:00', '2026-03-29 21:00', '2026-03-30 21:00']);

    DB::table('treatment_doses')->delete();
    $autumn = bilastine(time: '21:00');
    app(DoseGenerator::class)->generate($autumn, Carbon::parse('2026-10-24', 'Europe/Paris'), 3);

    expect(dueTimes())->toBe(['2026-10-24 21:00', '2026-10-25 21:00', '2026-10-26 21:00'])
        ->and(DB::table('treatment_doses')->where('treatment_id', $autumn->id)->count())->toBe(3);
});

it('moves a time that does not exist to the next valid hour, once', function () {
    $treatment = bilastine(time: '02:30');

    app(DoseGenerator::class)->generate($treatment, Carbon::parse('2026-03-29', 'Europe/Paris'), 1);

    expect(dueTimes())->toBe(['2026-03-29 03:30']);
});

it('creates nothing for a paused, as needed or finished treatment', function () {
    $generator = app(DoseGenerator::class);
    $from = Carbon::parse('2026-10-20', 'Europe/Paris');

    foreach ([
        bilastine(['paused' => true]),
        bilastine(['schedule' => 'as_needed']),
        bilastine(['ends_on' => '2026-10-19']),
    ] as $treatment) {
        expect($generator->generate($treatment, $from, 3))->toBe(0);
    }
});

it('skips slots earlier than the notBefore instant', function () {
    $treatment = bilastine();

    $created = app(DoseGenerator::class)->generate(
        $treatment,
        Carbon::parse('2026-10-20', 'Europe/Paris'),
        2,
        Carbon::parse('2026-10-20 22:00', 'Europe/Paris'),
    );

    expect($created)->toBe(1)->and(dueTimes())->toBe(['2026-10-21 21:00']);
});

it('resyncs: keeps history, replaces future pending doses', function () {
    Carbon::setTestNow(Carbon::parse('2026-10-20 12:00', 'Europe/Paris'));
    $treatment = bilastine();
    $time = $treatment->times()->firstOrFail();
    $generator = app(DoseGenerator::class);
    $generator->generate($treatment, Carbon::parse('2026-10-19', 'Europe/Paris'), 4);

    TreatmentDose::query()->withoutGlobalScopes()->where('due_at', '<', now()->utc())->update(['status' => 'taken', 'taken_at' => now()]);

    $time->update(['time' => '22:30']);
    $generator->resync($treatment->fresh());

    expect(dueTimes())->toBe([
        '2026-10-19 21:00',
        '2026-10-20 22:30',
        '2026-10-21 22:30',
        '2026-10-22 22:30',
    ])->and(TreatmentDose::query()->withoutGlobalScopes()->where('status', 'taken')->count())->toBe(1);
});

it('generates for every active treatment with the command', function () {
    Carbon::setTestNow(Carbon::parse('2026-10-20 00:05', 'Europe/Paris'));
    bilastine();
    bilastine(['paused' => true]);

    $this->artisan('treatments:generate')->assertSuccessful();

    expect(DB::table('treatment_doses')->count())->toBe(3);
});
