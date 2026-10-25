<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveTreatmentSlotRequest;
use App\Models\TreatmentSlot;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class TreatmentSlotController extends Controller
{
    public function store(SaveTreatmentSlotRequest $request): RedirectResponse
    {
        Gate::authorize('create', TreatmentSlot::class);

        TreatmentSlot::create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Créneau enregistré.')]);

        return back();
    }

    public function update(SaveTreatmentSlotRequest $request, TreatmentSlot $slot): RedirectResponse
    {
        Gate::authorize('update', $slot);

        $slot->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Créneau modifié.')]);

        return back();
    }

    /** The dose times that were in the slot stay, without a slot: the day page files them under "Autres". */
    public function destroy(TreatmentSlot $slot): RedirectResponse
    {
        Gate::authorize('delete', $slot);

        $slot->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Créneau supprimé.')]);

        return back();
    }
}
