<?php

namespace App\Services\Weight;

use App\Models\User;
use App\Services\Stats\StatsPeriod;
use App\Support\CalendarDay;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class WeightStats
{
    public function period(User $user, string $key): StatsPeriod
    {
        if ($key !== 'all') {
            return StatsPeriod::resolve($key);
        }

        $today = CalendarDay::today();
        $first = DB::table('weight_entries')->where('user_id', $user->id)->min('date');

        return new StatsPeriod(
            'all',
            $first === null ? $today->subDays(29) : CarbonImmutable::parse((string) $first)->startOfDay(),
            $today,
        );
    }

    /**
     * Every weighing, ascending, with the delta to the previous one.
     *
     * @return list<array{id: int, date: string, weight_kg: float, delta_kg: ?float}>
     */
    public function history(User $user): array
    {
        $rows = DB::select(
            'SELECT id, date, weight_kg, weight_kg - LAG(weight_kg) OVER (ORDER BY date) AS delta
             FROM weight_entries WHERE user_id = ? ORDER BY date',
            [$user->id],
        );

        return array_values(array_map(fn (\stdClass $row) => [
            'id' => (int) $row->id,
            'date' => (string) $row->date,
            'weight_kg' => round((float) $row->weight_kg, 1),
            'delta_kg' => $row->delta === null ? null : round((float) $row->delta, 1),
        ], $rows));
    }

    /**
     * @param  list<array{id: int, date: string, weight_kg: float, delta_kg: ?float}>  $history
     * @return array{date: string, weight_kg: float, days_ago: int}|null
     */
    public function latest(array $history): ?array
    {
        $last = $history === [] ? null : $history[array_key_last($history)];

        if ($last === null) {
            return null;
        }

        return [
            'date' => $last['date'],
            'weight_kg' => $last['weight_kg'],
            'days_ago' => (int) CarbonImmutable::parse($last['date'])->diffInDays(CalendarDay::today()),
        ];
    }

    /**
     * @param  list<array{id: int, date: string, weight_kg: float, delta_kg: ?float}>  $history
     * @return list<array{id: int, date: string, weight_kg: float, delta_kg: ?float}>
     */
    public function window(array $history, StatsPeriod $period): array
    {
        $from = $period->from->toDateString();
        $to = $period->to->toDateString();

        return array_values(array_filter($history, fn (array $entry) => $entry['date'] >= $from && $entry['date'] <= $to));
    }

    /**
     * @param  list<array{id: int, date: string, weight_kg: float, delta_kg: ?float}>  $window
     * @return array{count: int, first: ?array{date: string, weight_kg: float}, last: ?array{date: string, weight_kg: float}, change_kg: ?float, min: ?array{date: string, weight_kg: float}, max: ?array{date: string, weight_kg: float}, avg_kg: ?float}
     */
    public function summary(array $window): array
    {
        if ($window === []) {
            return ['count' => 0, 'first' => null, 'last' => null, 'change_kg' => null, 'min' => null, 'max' => null, 'avg_kg' => null];
        }

        $point = fn (array $entry) => ['date' => $entry['date'], 'weight_kg' => $entry['weight_kg']];
        $first = $window[0];
        $last = $window[array_key_last($window)];
        $min = $first;
        $max = $first;

        foreach ($window as $entry) {
            if ($entry['weight_kg'] < $min['weight_kg']) {
                $min = $entry;
            }
            if ($entry['weight_kg'] > $max['weight_kg']) {
                $max = $entry;
            }
        }

        return [
            'count' => count($window),
            'first' => $point($first),
            'last' => $point($last),
            'change_kg' => count($window) < 2 ? null : round($last['weight_kg'] - $first['weight_kg'], 1),
            'min' => $point($min),
            'max' => $point($max),
            'avg_kg' => round(array_sum(array_column($window, 'weight_kg')) / count($window), 1),
        ];
    }
}
