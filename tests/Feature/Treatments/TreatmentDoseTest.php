<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\User;
use Illuminate\Support\Carbon;

beforeEach(function () {
    Carbon::setTestNow(Carbon::parse('2026-10-20 21:10', 'Europe/Paris'));
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
    $this->treatment = Treatment::factory()->for($this->user)->create();
    $this->dose = TreatmentDose::factory()->for($this->treatment)->dueAt(Carbon::parse('2026-10-20 21:00', 'Europe/Paris'))->create();
});

afterEach(fn () => Carbon::setTestNow());

it('marks a dose as taken now', function () {
    $this->post(route('treatments.doses.take', $this->dose))->assertRedirect();

    expect($this->dose->fresh())
        ->status->toBe('taken')
        ->and($this->dose->fresh()->taken_at->format('H:i'))->toBe('21:10');
});

it('marks a dose as taken at a given time', function () {
    $this->post(route('treatments.doses.take', $this->dose), ['taken_at' => '2026-10-20T20:55'])->assertRedirect();

    expect($this->dose->fresh()->taken_at->format('Y-m-d H:i'))->toBe('2026-10-20 20:55');
});

it('refuses a taken time in the future', function () {
    $this->post(route('treatments.doses.take', $this->dose), ['taken_at' => '2026-10-20T23:30'])->assertSessionHasErrors('taken_at');

    expect($this->dose->fresh()->status)->toBe('pending');
});

it('skips a dose and puts it back to pending, keeping the notification mark', function () {
    $this->dose->update(['notified_at' => now()]);

    $this->post(route('treatments.doses.skip', $this->dose))->assertRedirect();
    expect($this->dose->fresh()->status)->toBe('skipped');

    $this->post(route('treatments.doses.take', $this->dose))->assertRedirect();
    $this->post(route('treatments.doses.reset', $this->dose))->assertRedirect();

    expect($this->dose->fresh())->status->toBe('pending')->taken_at->toBeNull()
        ->and($this->dose->fresh()->notified_at)->not->toBeNull();
});

it('refuses to touch another user s dose', function () {
    $other = TreatmentDose::factory()->for(Treatment::factory()->for(User::factory()->create())->create())->create();

    $this->post(route('treatments.doses.take', $other))->assertNotFound();
    $this->post(route('treatments.doses.skip', $other))->assertNotFound();
    $this->post(route('treatments.doses.reset', $other))->assertNotFound();

    expect($other->fresh()->status)->toBe('pending');
});

it('notes an intake of an as needed treatment, without a planned time', function () {
    $paracetamol = Treatment::factory()->for($this->user)->create(['schedule' => 'as_needed']);

    $this->post(route('treatments.doses.store', $paracetamol), ['taken_at' => '2026-10-20T07:30'])->assertRedirect();

    $dose = TreatmentDose::query()->where('treatment_id', $paracetamol->id)->sole();

    expect($dose->due_at)->toBeNull()
        ->and($dose->status)->toBe('taken')
        ->and($dose->taken_at->format('Y-m-d H:i'))->toBe('2026-10-20 07:30')
        ->and($dose->user_id)->toBe($this->user->id);
});

it('refuses a free intake on a scheduled treatment or another user s treatment', function () {
    $this->post(route('treatments.doses.store', $this->treatment), ['taken_at' => '2026-10-20T07:30'])->assertStatus(422);

    $other = Treatment::factory()->for(User::factory()->create())->create(['schedule' => 'as_needed']);

    $this->post(route('treatments.doses.store', $other), ['taken_at' => '2026-10-20T07:30'])->assertNotFound();
});

it('notes a free intake at the moment of the request when no time is sent, and refuses the future', function () {
    $paracetamol = Treatment::factory()->for($this->user)->create(['schedule' => 'as_needed']);

    $this->post(route('treatments.doses.store', $paracetamol), [])->assertSessionHasNoErrors();

    expect(TreatmentDose::query()->where('treatment_id', $paracetamol->id)->sole()->taken_at->format('H:i'))->toBe('21:10');

    $this->post(route('treatments.doses.store', $paracetamol), ['taken_at' => '2026-10-21T07:30'])->assertSessionHasErrors('taken_at');
});

it('notes a one-off intake and creates its as needed treatment on the fly', function () {
    $this->post(route('treatments.doses.one-off'), ['name' => 'Ibuprofène', 'dose' => '400 mg', 'taken_at' => '2026-10-20T08:15'])->assertRedirect();

    $treatment = Treatment::query()->where('name', 'Ibuprofène')->sole();
    $dose = TreatmentDose::query()->where('treatment_id', $treatment->id)->sole();

    expect($treatment->schedule)->toBe('as_needed')
        ->and($treatment->remind)->toBeFalse()
        ->and($treatment->dose)->toBe('400 mg')
        ->and($dose->due_at)->toBeNull()
        ->and($dose->status)->toBe('taken')
        ->and($dose->taken_at->format('Y-m-d H:i'))->toBe('2026-10-20 08:15');
});

it('reuses the as needed treatment of the same name', function () {
    $this->post(route('treatments.doses.one-off'), ['name' => 'Doliprane'])->assertRedirect();
    $this->post(route('treatments.doses.one-off'), ['name' => ' doliprane '])->assertRedirect();

    expect(Treatment::query()->where('schedule', 'as_needed')->count())->toBe(1)
        ->and(TreatmentDose::query()->whereNull('due_at')->count())->toBe(2);
});

it('validates a one-off intake', function () {
    $this->post(route('treatments.doses.one-off'), ['name' => ''])->assertSessionHasErrors('name');
    $this->post(route('treatments.doses.one-off'), ['name' => 'Xanax', 'taken_at' => '2026-10-20T23:30'])->assertSessionHasErrors('taken_at');
});
