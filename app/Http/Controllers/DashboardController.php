<?php

namespace App\Http\Controllers;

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
        $generator->ensureFor($user, $today);
        $day = $journal->forDate($user, $today);
        $history = $weights->history($user);
        $latest = $weights->latest($history);
        $last = $history === [] ? null : $history[array_key_last($history)];

        return Inertia::render('dashboard', [
            'today' => $today->toDateString(),
            'budget' => $day['budget'],
            'totals' => $day['totals'],
            'transit' => $transit->forDate($user, $today)['summary'],
            'treatments' => $treatments->forDate($user, $today)['summary'],
            'weight' => $latest === null ? null : [...$latest, 'delta_kg' => $last['delta_kg'] ?? null],
            'bmi' => $latest === null ? null : BmiCalculator::describe($latest['weight_kg'], $user->height_cm),
        ]);
    }
}
