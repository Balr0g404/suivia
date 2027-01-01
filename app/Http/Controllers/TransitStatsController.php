<?php

namespace App\Http\Controllers;

use App\Http\Requests\TransitStatsRequest;
use App\Models\TransitIntervention;
use App\Services\Transit\InterventionComparison;
use App\Services\Transit\TransitStatsQuery;
use App\Support\CalendarDay;
use Carbon\CarbonImmutable;
use Inertia\Inertia;
use Inertia\Response;

class TransitStatsController extends Controller
{
    public function __invoke(TransitStatsRequest $request, TransitStatsQuery $stats, InterventionComparison $comparison): Response
    {
        $user = $request->user();
        $period = $request->period();
        $today = CalendarDay::today();

        $days = $stats->days($user, $period);
        $excluded = $stats->excludedDates($user, $period);
        $rows = $user->transitInterventions()->orderByDesc('starts_on')->orderByDesc('id')->get();

        $selectedId = $request->selectedIntervention();
        $selected = $selectedId === null ? null : $rows->firstWhere('id', $selectedId);

        return Inertia::render('transit/stats', [
            'period' => [
                'key' => $period->key,
                'from' => $period->from->toDateString(),
                'to' => $period->to->toDateString(),
                'days' => $period->days(),
            ],
            'summary' => $stats->summary($days, $period->days(), count($excluded)),
            'series' => $stats->series($days, $period, $excluded),
            'interventions' => array_values($rows->map(fn (TransitIntervention $row) => [
                'id' => $row->id,
                'name' => $row->name,
                'kind' => $row->kind,
                'starts_on' => $row->starts_on->toDateString(),
                'ends_on' => $row->ends_on?->toDateString(),
            ])->all()),
            'bands' => $this->bands(array_values($rows->all()), $period->from, $period->to, $today),
            'before_days' => $request->beforeDays(),
            'selected' => $selected?->id,
            'comparison' => $selected === null ? null : $comparison->compare($user, $selected, $request->beforeDays(), $today),
        ]);
    }

    /**
     * Interventions overlapping the window, clipped to it, oldest first.
     *
     * @param  list<TransitIntervention>  $rows
     * @return list<array{id: int, name: string, from: string, to: string}>
     */
    private function bands(array $rows, CarbonImmutable $from, CarbonImmutable $to, CarbonImmutable $today): array
    {
        $bands = [];

        foreach ($rows as $row) {
            $start = CarbonImmutable::parse($row->starts_on->toDateString());
            $end = $row->ends_on === null ? $today : CarbonImmutable::parse($row->ends_on->toDateString());

            if ($start->greaterThan($to) || $end->lessThan($from)) {
                continue;
            }

            $bands[] = [
                'id' => $row->id,
                'name' => $row->name,
                'from' => ($start->lessThan($from) ? $from : $start)->toDateString(),
                'to' => ($end->greaterThan($to) ? $to : $end)->toDateString(),
            ];
        }

        usort($bands, fn (array $a, array $b) => $a['from'] <=> $b['from'] ?: $a['id'] <=> $b['id']);

        return $bands;
    }
}
