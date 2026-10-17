<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveNightWindowRequest;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class TransitSettingsController extends Controller
{
    public function updateNight(SaveNightWindowRequest $request): RedirectResponse
    {
        $request->user()->forceFill([
            'night_starts_at' => $request->validated('night_starts_at').':00',
            'night_ends_at' => $request->validated('night_ends_at').':00',
        ])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Heures de nuit enregistrées.')]);

        return back();
    }
}
