<?php

namespace App\Services\Transit;

use App\Models\TransitIntervention;
use App\Models\User;
use App\Services\Stats\StatsPeriod;
use Carbon\CarbonImmutable;

class InterventionComparison
{
    private const LOW_DATA_DAYS = 7;

    /** Comparison key => path in the window summary. */
    private const INDICATORS = [
        'voids_avg' => ['voids', 'avg'],
        'nocturias_avg' => ['nocturias_avg'],
        'urgent_episodes_avg' => ['urgent_episodes_avg'],
        'urgency_avg' => ['urgency_avg'],
        'leaks_avg' => ['leaks_avg'],
        'day_interval_min' => ['day_interval_min'],
        'night_interval_min' => ['night_interval_min'],
        'stools_avg' => ['stools', 'avg'],
        'bristol_avg' => ['bristol_avg'],
    ];

    public function __construct(private readonly TransitStatsQuery $stats) {}

    /**
     * @return array<string, mixed>
     */
    public function compare(User $user, TransitIntervention $intervention, int $beforeDays, CarbonImmutable $today): array
    {
        $today = $today->startOfDay();
        $start = CarbonImmutable::parse($intervention->starts_on->toDateString());
        $end = $intervention->ends_on === null ? null : CarbonImmutable::parse($intervention->ends_on->toDateString());

        $ranges = [
            'before' => [$start->subDays($beforeDays), $start->subDay()],
            'during' => $start->greaterThan($today) ? null : [$start, ($end === null || $end->greaterThan($today)) ? $today : $end],
            'after' => $end !== null && $end->lessThan($today) && $end->addDay()->lessThanOrEqualTo($today)
                ? [$end->addDay(), $end->addDays($beforeDays)->greaterThan($today) ? $today : $end->addDays($beforeDays)]
                : null,
        ];

        $windows = [];
        $lowData = [];
        foreach ($ranges as $name => $range) {
            if ($range === null) {
                $windows[$name] = null;
                $lowData[$name] = false;

                continue;
            }

            $period = new StatsPeriod('custom', $range[0], $range[1]);
            $summary = $this->stats->summary(
                $this->stats->days($user, $period),
                $period->days(),
                count($this->stats->excludedDates($user, $period)),
            );

            $windows[$name] = ['from' => $range[0]->toDateString(), 'to' => $range[1]->toDateString(), 'summary' => $summary];
            $lowData[$name] = $summary['tracked_days'] < self::LOW_DATA_DAYS;
        }

        return [
            'intervention' => [
                'id' => $intervention->id,
                'name' => $intervention->name,
                'kind' => $intervention->kind,
                'starts_on' => $start->toDateString(),
                'ends_on' => $end?->toDateString(),
            ],
            'before_days' => $beforeDays,
            'windows' => $windows,
            'deltas' => [
                'during' => $this->deltas($windows['before'], $windows['during']),
                'after' => $this->deltas($windows['before'], $windows['after']),
            ],
            'low_data' => $lowData,
            'overlaps' => $this->overlaps($user, $intervention, $ranges, $today),
        ];
    }

    /**
     * @param  array<string, mixed>|null  $before
     * @param  array<string, mixed>|null  $other
     * @return array<string, array{base: ?float, value: ?float, abs: ?float, pct: ?float}>
     */
    private function deltas(?array $before, ?array $other): array
    {
        $result = [];

        foreach (self::INDICATORS as $key => $path) {
            $base = $before === null ? null : $this->read($before['summary'], $path);
            $value = $other === null ? null : $this->read($other['summary'], $path);
            $abs = $base === null || $value === null ? null : round($value - $base, 1);

            $result[$key] = [
                'base' => $base,
                'value' => $value,
                'abs' => $abs,
                'pct' => $abs === null || $base == 0.0 ? null : round($abs / $base * 100, 1),
            ];
        }

        return $result;
    }

    /**
     * @param  array<string, mixed>  $summary
     * @param  list<string>  $path
     */
    private function read(array $summary, array $path): ?float
    {
        $value = $summary;
        foreach ($path as $segment) {
            $value = $value[$segment] ?? null;
        }

        return $value === null ? null : (float) $value;
    }

    /**
     * Other interventions overlapping any of the computed windows.
     *
     * @param  array<string, array{0: CarbonImmutable, 1: CarbonImmutable}|null>  $ranges
     * @return list<array{id: int, name: string}>
     */
    private function overlaps(User $user, TransitIntervention $intervention, array $ranges, CarbonImmutable $today): array
    {
        $active = array_values(array_filter($ranges));

        if ($active === []) {
            return [];
        }

        $others = $user->transitInterventions()->where('id', '!=', $intervention->id)->orderBy('starts_on')->get();
        $result = [];

        foreach ($others as $other) {
            $otherStart = CarbonImmutable::parse($other->starts_on->toDateString());
            $otherEnd = $other->ends_on === null ? $today : CarbonImmutable::parse($other->ends_on->toDateString());

            foreach ($active as [$from, $to]) {
                if ($otherStart->lessThanOrEqualTo($to) && $otherEnd->greaterThanOrEqualTo($from)) {
                    $result[] = ['id' => $other->id, 'name' => $other->name];

                    break;
                }
            }
        }

        return $result;
    }
}
