<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveTreatmentRequest;
use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\TreatmentSlot;
use App\Models\TreatmentTime;
use App\Services\DoseGenerator;
use App\Support\CalendarDay;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class TreatmentController extends Controller
{
    public function manage(Request $request): Response
    {
        $today = CalendarDay::today()->toDateString();

        $treatments = $request->user()->treatments()->whereNull('archived_at')->with('times')->orderBy('name')->orderBy('id')->get()
            ->map(fn (Treatment $treatment): array => [
                'id' => $treatment->id,
                'name' => $treatment->name,
                'dose' => $treatment->dose,
                'notes' => $treatment->notes,
                'schedule' => $treatment->schedule,
                'weekdays' => $treatment->weekdays,
                'interval_days' => $treatment->interval_days,
                'starts_on' => $treatment->starts_on->toDateString(),
                'ends_on' => $treatment->ends_on?->toDateString(),
                'paused' => $treatment->paused,
                'remind' => $treatment->remind,
                'reminder_delay_minutes' => $treatment->reminder_delay_minutes,
                'min_interval_minutes' => $treatment->min_interval_minutes,
                'times' => $treatment->times->map(fn (TreatmentTime $time): array => ['time' => $time->time, 'dose' => $time->dose, 'slot_id' => $time->slot_id])->values()->all(),
                'status' => self::status($treatment, $today),
            ]);

        $rank = ['active' => 0, 'paused' => 1, 'planned' => 2, 'ended' => 3];

        return Inertia::render('treatments/manage', [
            'today' => $today,
            'slots' => $request->user()->treatmentSlots()->orderBy('time')->orderBy('name')->get(['id', 'name', 'time'])
                ->map(fn (TreatmentSlot $slot): array => ['id' => $slot->id, 'name' => $slot->name, 'time' => $slot->time])->values()->all(),
            'treatments' => array_values($treatments->sortBy(fn (array $item) => $rank[$item['status']])->values()->all()),
        ]);
    }

    public function store(SaveTreatmentRequest $request, DoseGenerator $generator): RedirectResponse
    {
        Gate::authorize('create', Treatment::class);

        $treatment = DB::transaction(function () use ($request) {
            $treatment = Treatment::create($this->attributes($request->validated()));
            $this->syncTimes($treatment, $request->validated('times') ?? []);

            return $treatment;
        });

        $generator->resync($treatment->load('times'));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Traitement enregistré.')]);

        return to_route('treatments.manage');
    }

    public function update(SaveTreatmentRequest $request, Treatment $treatment, DoseGenerator $generator): RedirectResponse
    {
        Gate::authorize('update', $treatment);
        abort_if($treatment->archived_at !== null, 404);

        DB::transaction(function () use ($request, $treatment) {
            $treatment->update($this->attributes($request->validated()));
            $this->syncTimes($treatment, $request->validated('times') ?? []);
        });

        $generator->resync($treatment->load('times'));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Traitement modifié.')]);

        return to_route('treatments.manage');
    }

    public function destroy(Treatment $treatment): RedirectResponse
    {
        Gate::authorize('delete', $treatment);
        abort_if($treatment->archived_at !== null, 404);

        // Archived, not erased: what was taken or skipped stays in the history, the rest of the plan goes.
        $treatment->forceFill(['archived_at' => now()])->save();
        $treatment->doses()->where('status', TreatmentDose::STATUS_PENDING)->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Traitement supprimé.')]);

        return to_route('treatments.manage');
    }

    public function pause(Treatment $treatment, DoseGenerator $generator): RedirectResponse
    {
        Gate::authorize('update', $treatment);
        abort_if($treatment->archived_at !== null, 404);

        $treatment->update(['paused' => ! $treatment->paused]);
        $generator->resync($treatment->load('times'));

        Inertia::flash('toast', ['type' => 'success', 'message' => $treatment->paused ? __('Traitement mis en pause.') : __('Traitement repris.')]);

        return to_route('treatments.manage');
    }

    public function end(Treatment $treatment, DoseGenerator $generator): RedirectResponse
    {
        Gate::authorize('update', $treatment);
        abort_if($treatment->archived_at !== null, 404);

        $treatment->update(['ends_on' => max(CalendarDay::today()->toDateString(), $treatment->starts_on->toDateString())]);
        $generator->resync($treatment->load('times'));

        // Ending means "no more from now on": the slots still to come today go too (the day itself stays in the history).
        TreatmentDose::query()
            ->where('treatment_id', $treatment->id)
            ->where('status', TreatmentDose::STATUS_PENDING)
            ->where('due_at', '>=', now()->utc())
            ->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Traitement terminé.')]);

        return to_route('treatments.manage');
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function attributes(array $data): array
    {
        unset($data['times']);

        // A form posts the weekdays as text ("1"); store numbers.
        if (isset($data['weekdays'])) {
            $data['weekdays'] = array_map('intval', $data['weekdays']);
        }

        // The delay field is not sent when the reminder is off.
        $data['reminder_delay_minutes'] = (int) ($data['reminder_delay_minutes'] ?? 0);

        return $data + ['weekdays' => null, 'interval_days' => null, 'min_interval_minutes' => null];
    }

    /**
     * Keeps the rows of times that stay (so their history stays attached), adds the new ones, drops the others.
     *
     * @param  list<array{time: string, dose?: string|null, slot_id?: int|null}>  $times
     */
    private function syncTimes(Treatment $treatment, array $times): void
    {
        $wanted = collect($times)->keyBy('time');

        $treatment->times()->whereNotIn('time', $wanted->keys()->all())->delete();

        foreach ($wanted as $time => $row) {
            $treatment->times()->updateOrCreate(['time' => $time], ['dose' => $row['dose'] ?? null, 'slot_id' => $row['slot_id'] ?? null]);
        }
    }

    private static function status(Treatment $treatment, string $today): string
    {
        return match (true) {
            $treatment->paused => 'paused',
            $treatment->ends_on !== null && $treatment->ends_on->toDateString() < $today => 'ended',
            $treatment->starts_on->toDateString() > $today => 'planned',
            default => 'active',
        };
    }
}
