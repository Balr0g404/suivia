<?php

use App\Models\Treatment;
use App\Models\TreatmentSlot;
use App\Models\TreatmentTime;
use App\Models\User;
use App\Services\TreatmentSlotDefaults;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

it('names the default slot of a time', function (string $time, string $name) {
    expect(TreatmentSlotDefaults::nameForTime($time))->toBe($name);
})->with([
    ['03:00', 'Matin'],
    ['10:59', 'Matin'],
    ['11:00', 'Midi'],
    ['14:59', 'Midi'],
    ['15:00', 'Soir'],
    ['21:59', 'Soir'],
    ['22:00', 'Coucher'],
    ['23:59', 'Coucher'],
]);

it('gives a new user the four default slots, ordered by time', function () {
    $user = User::factory()->create();

    $slots = TreatmentSlot::withoutGlobalScopes()->where('user_id', $user->id)->orderBy('time')->get();

    expect($slots->pluck('name')->all())->toBe(['Matin', 'Midi', 'Soir', 'Coucher'])
        ->and($slots->pluck('time')->all())->toBe(['08:00', '12:00', '20:00', '22:30']);
});

it('does not duplicate the defaults when seeded twice', function () {
    $user = User::factory()->create();

    TreatmentSlotDefaults::seed($user);
    TreatmentSlotDefaults::seed($user);

    expect(TreatmentSlot::withoutGlobalScopes()->where('user_id', $user->id)->count())->toBe(4);
});

it('refuses a slot time that is not HH:MM', function () {
    $user = User::factory()->create();

    DB::table('treatment_slots')->insert(['user_id' => $user->id, 'name' => 'Pause', 'time' => '25:00', 'created_at' => now(), 'updated_at' => now()]);
})->throws(QueryException::class);

it('refuses two slots with the same name for one user, whatever the case', function () {
    $user = User::factory()->create();

    DB::table('treatment_slots')->insert(['user_id' => $user->id, 'name' => 'matin', 'time' => '09:00', 'created_at' => now(), 'updated_at' => now()]);
})->throws(QueryException::class);

it('lets two users have a slot of the same name', function () {
    $first = User::factory()->create();
    $second = User::factory()->create();

    expect(TreatmentSlot::withoutGlobalScopes()->where('name', 'Matin')->whereIn('user_id', [$first->id, $second->id])->count())->toBe(2);
});

it('keeps the dose time when its slot is deleted', function () {
    $user = User::factory()->create();
    $slot = TreatmentSlot::withoutGlobalScopes()->where('user_id', $user->id)->where('name', 'Soir')->firstOrFail();
    $treatment = Treatment::factory()->for($user)->create();
    $time = TreatmentTime::factory()->for($treatment)->create(['time' => '20:00', 'slot_id' => $slot->id]);

    $slot->delete();

    expect($time->fresh())->not->toBeNull()
        ->and($time->fresh()->slot_id)->toBeNull();
});

it('refuses a minimum interval outside 5 minutes to 7 days', function (int $minutes) {
    Treatment::factory()->asNeeded($minutes)->create();
})->with([4, 10081])->throws(QueryException::class);

it('stores a minimum interval on a one-off treatment', function () {
    $treatment = Treatment::factory()->asNeeded(360)->create();

    expect($treatment->fresh()->schedule)->toBe('as_needed')
        ->and($treatment->fresh()->min_interval_minutes)->toBe(360);
});
