<?php

namespace App\Http\Controllers;

use App\Http\Requests\StatsRequest;
use App\Services\Stats\StatsQuery;
use Inertia\Inertia;
use Inertia\Response;

class StatsController extends Controller
{
    public function index(StatsRequest $request, StatsQuery $stats): Response
    {
        $user = $request->user();
        $period = $request->period();

        $series = $stats->series($user, $period);
        $summary = $stats->summary($series);

        return Inertia::render('stats/index', [
            'period' => [
                'key' => $period->key,
                'from' => $period->from->toDateString(),
                'to' => $period->to->toDateString(),
                'days' => $period->days(),
            ],
            'summary' => $summary,
            'series' => $series,
            'macros' => $stats->macros($user, $period),
            'foods' => $stats->foods($user, $period),
            'meals' => $stats->meals($user, $period, $summary['tracked_days']),
            'months' => $stats->months($user, $period),
        ]);
    }
}
