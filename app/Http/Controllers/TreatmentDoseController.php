<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveDoseRequest;
use App\Http\Requests\SaveOneOffDoseRequest;
use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Support\CalendarDay;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class TreatmentDoseController extends Controller
{
    public function take(SaveDoseRequest $request, TreatmentDose $dose): RedirectResponse
    {
        Gate::authorize('update', $dose);

        $dose->update([
            'status' => TreatmentDose::STATUS_TAKEN,
            'taken_at' => $this->takenAt($request->validated('taken_at')),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Prise enregistrée.')]);

        return back();
    }

    public function skip(TreatmentDose $dose): RedirectResponse
    {
        Gate::authorize('update', $dose);

        $dose->update(['status' => TreatmentDose::STATUS_SKIPPED, 'taken_at' => null]);

        return back();
    }

    public function reset(TreatmentDose $dose): RedirectResponse
    {
        Gate::authorize('update', $dose);

        $dose->update(['status' => TreatmentDose::STATUS_PENDING, 'taken_at' => null]);

        return back();
    }

    public function store(SaveDoseRequest $request, Treatment $treatment): RedirectResponse
    {
        Gate::authorize('update', $treatment);

        abort_if($treatment->archived_at !== null, 404);
        abort_unless($treatment->schedule === 'as_needed', 422);

        TreatmentDose::create([
            'treatment_id' => $treatment->id,
            'user_id' => $treatment->user_id,
            'due_at' => null,
            'status' => TreatmentDose::STATUS_TAKEN,
            'taken_at' => $this->takenAt($request->validated('taken_at')),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Prise enregistrée.')]);

        return back();
    }

    /**
     * A one-off intake (painkiller, anxiolytic…) outside any plan: it is filed under an "as needed" treatment of the
     * same name, created on the fly the first time, so the next intake is one tap away from the day's list.
     */
    public function oneOff(SaveOneOffDoseRequest $request): RedirectResponse
    {
        Gate::authorize('create', Treatment::class);

        $name = trim($request->validated('name'));

        $treatment = $request->user()->treatments()
            ->where('schedule', 'as_needed')
            ->whereNull('archived_at')
            ->whereRaw('lower(name) = ?', [mb_strtolower($name)])
            ->orderBy('id')
            ->first()
            ?? Treatment::create([
                'name' => $name,
                'dose' => $request->validated('dose'),
                'schedule' => 'as_needed',
                'starts_on' => CalendarDay::today()->toDateString(),
                'remind' => false,
                'reminder_delay_minutes' => 0,
            ]);

        TreatmentDose::create([
            'treatment_id' => $treatment->id,
            'user_id' => $treatment->user_id,
            'due_at' => null,
            'status' => TreatmentDose::STATUS_TAKEN,
            'taken_at' => $this->takenAt($request->validated('taken_at')),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Prise enregistrée.')]);

        return back();
    }

    private function takenAt(?string $value): CarbonInterface
    {
        return $value === null
            ? now()
            : Carbon::createFromFormat('Y-m-d\TH:i', $value, (string) config('app.timezone'));
    }
}
