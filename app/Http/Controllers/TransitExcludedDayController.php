<?php

namespace App\Http\Controllers;

use App\Models\TransitExcludedDay;
use App\Support\CalendarDay;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class TransitExcludedDayController extends Controller
{
    public function store(Request $request, string $date): RedirectResponse
    {
        $day = CalendarDay::parse($date)->toDateString();

        abort_if($day > CalendarDay::today()->toDateString(), 422);

        // The unique index makes a double click or a second tab harmless.
        TransitExcludedDay::query()->insertOrIgnore([
            'user_id' => $request->user()->id,
            'date' => $day,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Journée exclue des statistiques.')]);

        return to_route('transit.show', $day);
    }

    public function destroy(Request $request, string $date): RedirectResponse
    {
        $day = CalendarDay::parse($date)->toDateString();

        $request->user()->transitExcludedDays()->where('date', $day)->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Journée réintégrée aux statistiques.')]);

        return to_route('transit.show', $day);
    }
}
