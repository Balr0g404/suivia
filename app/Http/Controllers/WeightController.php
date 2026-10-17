<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveWeightGoalRequest;
use App\Http\Requests\SaveWeightRequest;
use App\Http\Requests\WeightPeriodRequest;
use App\Models\WeightEntry;
use App\Models\WeightGoal;
use App\Services\BmiCalculator;
use App\Services\Weight\WeightGoalService;
use App\Services\Weight\WeightStats;
use App\Support\CalendarDay;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class WeightController extends Controller
{
    public function index(WeightPeriodRequest $request, WeightStats $stats, WeightGoalService $goals): Response
    {
        $user = $request->user();
        $period = $stats->period($user, $request->periodKey());
        $history = $stats->history($user);
        $window = $stats->window($history, $period);
        $latest = $stats->latest($history);
        $goal = $goals->active($user);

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
            'goal' => $goal === null ? null : $goals->progress($goal, $latest['weight_kg'] ?? null, CalendarDay::today()),
        ]);
    }

    public function store(SaveWeightRequest $request, WeightGoalService $goals): RedirectResponse
    {
        Gate::authorize('create', WeightEntry::class);

        $request->user()->weightEntries()->updateOrCreate(
            ['date' => $request->validated('date')],
            ['weight_kg' => $request->validated('weight_kg')],
        );

        $goals->syncAchievement($request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Poids enregistré.')]);

        return back();
    }

    public function destroy(Request $request, WeightEntry $entry, WeightGoalService $goals): RedirectResponse
    {
        Gate::authorize('delete', $entry);

        $entry->delete();

        $goals->syncAchievement($request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Pesée supprimée.')]);

        return back();
    }

    public function storeGoal(SaveWeightGoalRequest $request, WeightGoalService $goals): RedirectResponse
    {
        Gate::authorize('create', WeightGoal::class);

        $user = $request->user();
        $start = (float) $user->weightEntries()->orderByDesc('date')->value('weight_kg');

        $goals->create($user, $request->targetWeight(), $request->validated('target_date'), $start);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Objectif enregistré.')]);

        return back();
    }

    public function destroyGoal(Request $request, WeightGoalService $goals): RedirectResponse
    {
        $goals->deactivate($request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Objectif abandonné.')]);

        return back();
    }
}
