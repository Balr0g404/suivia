<?php

namespace App\Http\Controllers;

use App\Enums\Module;
use App\Services\BmiCalculator;
use App\Services\DayJournal;
use App\Services\DoseGenerator;
use App\Services\TransitDay;
use App\Services\TreatmentDay;
use App\Services\Weight\WeightStats;
use App\Support\CalendarDay;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, DayJournal $journal, TransitDay $transit, WeightStats $weights, TreatmentDay $treatments, DoseGenerator $generator): Response
    {
        $today = CalendarDay::today();
        $user = $request->user();
        $showTreatments = $user->hasModule(Module::Treatments);
        $showWeight = $user->hasModule(Module::Weight);

        if ($showTreatments) {
            $generator->ensureFor($user, $today);
        }

        $history = $showWeight ? $weights->history($user) : [];
        $latest = $weights->latest($history);
        $last = $history === [] ? null : $history[array_key_last($history)];

        $day = $user->hasModule(Module::Journal) ? $journal->forDate($user, $today) : null;

        return Inertia::render('dashboard', [
            'today' => $today->toDateString(),
            'budget' => $day['budget'] ?? null,
            'totals' => $day['totals'] ?? null,
            'transit' => $user->hasModule(Module::Transit) ? $transit->forDate($user, $today)['summary'] : null,
            'treatments' => $showTreatments ? $treatments->forDate($user, $today)['summary'] : null,
            'weight' => $latest === null ? null : [...$latest, 'delta_kg' => $last['delta_kg'] ?? null],
            'bmi' => $latest === null ? null : BmiCalculator::describe($latest['weight_kg'], $user->height_cm),
        ]);
    }
}
