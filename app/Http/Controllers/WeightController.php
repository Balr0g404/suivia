<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveWeightRequest;
use App\Http\Requests\WeightPeriodRequest;
use App\Models\WeightEntry;
use App\Services\BmiCalculator;
use App\Services\Weight\WeightStats;
use App\Support\CalendarDay;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class WeightController extends Controller
{
    public function index(WeightPeriodRequest $request, WeightStats $stats): Response
    {
        $user = $request->user();
        $period = $stats->period($user, $request->periodKey());
        $history = $stats->history($user);
        $window = $stats->window($history, $period);
        $latest = $stats->latest($history);

        return Inertia::render('weight/index', [
            'today' => CalendarDay::today()->toDateString(),
            'period' => [
                'key' => $period->key,
                'from' => $period->from->toDateString(),
                'to' => $period->to->toDateString(),
                'days' => $period->days(),
            ],
            'latest' => $latest,
            'summary' => $stats->summary($window),
            'series' => array_map(fn (array $entry) => ['date' => $entry['date'], 'weight_kg' => $entry['weight_kg']], $window),
            'entries' => array_reverse($window),
            'height_cm' => $user->height_cm,
            'bmi' => $latest === null ? null : BmiCalculator::describe($latest['weight_kg'], $user->height_cm),
        ]);
    }

    public function store(SaveWeightRequest $request): RedirectResponse
    {
        Gate::authorize('create', WeightEntry::class);

        $request->user()->weightEntries()->updateOrCreate(
            ['date' => $request->validated('date')],
            ['weight_kg' => $request->validated('weight_kg')],
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Poids enregistré.')]);

        return back();
    }

    public function destroy(WeightEntry $entry): RedirectResponse
    {
        Gate::authorize('delete', $entry);

        $entry->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Pesée supprimée.')]);

        return back();
    }
}
