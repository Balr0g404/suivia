<?php

namespace App\Services\Stats;

use App\Enums\Meal;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class StatsQuery
{
    /** SQL expression for the calories of one entry, rounded like NutritionCalculator::amount. */
    private const KCAL = 'ROUND(quantity_g * kcal_per_100g / 100, 2)';

    /**
     * One row per calendar day of the window, with the budget in force that day.
     *
     * @return list<array{date: string, kcal: ?float, entries: int, budget: ?int}>
     */
    public function series(User $user, StatsPeriod $period): array
    {
        $from = $period->from->toDateString();
        $to = $period->to->toDateString();

        $rows = DB::select(
            'WITH days AS (
                SELECT d::date AS day FROM generate_series(?::date, ?::date, interval \'1 day\') AS d
            ), totals AS (
                SELECT date AS day, SUM('.self::KCAL.') AS kcal, COUNT(*) AS entries
                FROM food_entries
                WHERE user_id = ? AND date BETWEEN ?::date AND ?::date
                GROUP BY date
            )
            SELECT days.day, totals.kcal, COALESCE(totals.entries, 0) AS entries, budget.daily_kcal AS budget
            FROM days
            LEFT JOIN totals ON totals.day = days.day
            LEFT JOIN LATERAL (
                SELECT cb.daily_kcal FROM calorie_budgets cb
                WHERE cb.user_id = ? AND cb.effective_from <= days.day
                ORDER BY cb.effective_from DESC LIMIT 1
            ) budget ON true
            ORDER BY days.day',
            [$from, $to, $user->id, $from, $to, $user->id],
        );

        return array_values(array_map(fn (\stdClass $row) => [
            'date' => (string) $row->day,
            'kcal' => $row->kcal === null ? null : (float) $row->kcal,
            'entries' => (int) $row->entries,
            'budget' => $row->budget === null ? null : (int) $row->budget,
        ], $rows));
    }

    /**
     * @param  list<array{date: string, kcal: ?float, entries: int, budget: ?int}>  $series
     * @return array{window_days: int, tracked_days: int, untracked_days: int, avg_kcal: ?float, min: ?array{date: string, kcal: float}, max: ?array{date: string, kcal: float}, days_over: int, days_with_budget: int, cumulative_gap: ?float, avg_budget: ?float}
     */
    public function summary(array $series): array
    {
        $tracked = array_values(array_filter($series, fn (array $day) => $day['kcal'] !== null));
        $withBudget = array_values(array_filter($tracked, fn (array $day) => $day['budget'] !== null));

        $min = null;
        $max = null;
        foreach ($tracked as $day) {
            if ($min === null || $day['kcal'] < $min['kcal']) {
                $min = ['date' => $day['date'], 'kcal' => (float) $day['kcal']];
            }
            if ($max === null || $day['kcal'] > $max['kcal']) {
                $max = ['date' => $day['date'], 'kcal' => (float) $day['kcal']];
            }
        }

        $gap = array_sum(array_map(fn (array $day) => $day['budget'] - $day['kcal'], $withBudget));

        return [
            'window_days' => count($series),
            'tracked_days' => count($tracked),
            'untracked_days' => count($series) - count($tracked),
            'avg_kcal' => $tracked === [] ? null : round(array_sum(array_column($tracked, 'kcal')) / count($tracked), 1),
            'min' => $min,
            'max' => $max,
            'days_over' => count(array_filter($withBudget, fn (array $day) => $day['kcal'] > $day['budget'])),
            'days_with_budget' => count($withBudget),
            'cumulative_gap' => $withBudget === [] ? null : round((float) $gap, 1),
            'avg_budget' => $withBudget === [] ? null : round(array_sum(array_column($withBudget, 'budget')) / count($withBudget), 1),
        ];
    }

    /**
     * @return array{entries_count: int, protein: array<string, mixed>, carbs: array<string, mixed>, fat: array<string, mixed>}
     */
    public function macros(User $user, StatsPeriod $period): array
    {
        $select = ['COUNT(*) AS entries_count'];
        foreach (['protein', 'carbs', 'fat'] as $macro) {
            $column = "{$macro}_per_100g";
            $select[] = "COUNT({$column}) AS {$macro}_counted";
            $select[] = "SUM(ROUND(quantity_g * {$column} / 100, 2)) AS {$macro}_total";
            $select[] = "COUNT(DISTINCT date) FILTER (WHERE {$column} IS NOT NULL) AS {$macro}_days";
        }

        $row = DB::selectOne(
            'SELECT '.implode(', ', $select).' FROM food_entries WHERE user_id = ? AND date BETWEEN ?::date AND ?::date',
            [$user->id, $period->from->toDateString(), $period->to->toDateString()],
        );

        $entries = (int) $row->entries_count;
        $result = ['entries_count' => $entries];

        foreach (['protein', 'carbs', 'fat'] as $macro) {
            $counted = (int) $row->{"{$macro}_counted"};
            $days = (int) $row->{"{$macro}_days"};
            $total = $counted === 0 ? null : round((float) $row->{"{$macro}_total"}, 1);

            $result[$macro] = [
                'total' => $total,
                'counted' => $counted,
                'partial' => $counted > 0 && $counted < $entries,
                'days_with_macro' => $days,
                'avg_per_day' => $total === null || $days === 0 ? null : round($total / $days, 1),
            ];
        }

        return $result;
    }

    /**
     * @return array{by_kcal: list<array<string, mixed>>, by_frequency: list<array<string, mixed>>, by_density: list<array<string, mixed>>}
     */
    public function foods(User $user, StatsPeriod $period): array
    {
        $rows = DB::select(
            'SELECT LOWER(name) AS key, MODE() WITHIN GROUP (ORDER BY name) AS name, COUNT(*) AS occurrences,
                    SUM(quantity_g) AS total_g, SUM('.self::KCAL.') AS total_kcal
             FROM food_entries
             WHERE user_id = ? AND date BETWEEN ?::date AND ?::date
             GROUP BY LOWER(name)',
            [$user->id, $period->from->toDateString(), $period->to->toDateString()],
        );

        $foods = array_map(fn (\stdClass $row) => [
            'name' => (string) $row->name,
            'occurrences' => (int) $row->occurrences,
            'total_g' => round((float) $row->total_g, 2),
            'total_kcal' => round((float) $row->total_kcal, 2),
            'density' => (float) $row->total_g > 0 ? round((float) $row->total_kcal / (float) $row->total_g * 100, 1) : 0.0,
        ], $rows);

        $rank = function (callable $compare) use ($foods): array {
            $sorted = $foods;
            usort($sorted, fn (array $a, array $b) => $compare($a, $b) ?: strcmp($a['name'], $b['name']));

            return array_slice($sorted, 0, 10);
        };

        return [
            'by_kcal' => $rank(fn (array $a, array $b) => $b['total_kcal'] <=> $a['total_kcal']),
            'by_frequency' => $rank(fn (array $a, array $b) => ($b['occurrences'] <=> $a['occurrences']) ?: ($b['total_kcal'] <=> $a['total_kcal'])),
            'by_density' => $rank(fn (array $a, array $b) => $b['density'] <=> $a['density']),
        ];
    }

    /**
     * @return array{labels: list<array<string, mixed>>, days: list<array<string, mixed>>}
     */
    public function meals(User $user, StatsPeriod $period, int $trackedDays): array
    {
        $bindings = [$user->id, $period->from->toDateString(), $period->to->toDateString()];
        $order = array_flip(array_map(fn (Meal $meal) => $meal->value, Meal::cases()));
        $byMeal = fn (array $a, array $b) => ($order[$a['meal']] ?? 99) <=> ($order[$b['meal']] ?? 99);

        $labels = array_map(fn (\stdClass $row) => [
            'meal' => (string) $row->meal,
            'label' => Meal::from((string) $row->meal)->label(),
            'total_kcal' => round((float) $row->total_kcal, 2),
            'entries' => (int) $row->entries,
            'days' => (int) $row->days,
            'avg_per_tracked_day' => $trackedDays === 0 ? null : round((float) $row->total_kcal / $trackedDays, 1),
        ], DB::select(
            'SELECT meal, SUM('.self::KCAL.') AS total_kcal, COUNT(*) AS entries, COUNT(DISTINCT date) AS days
             FROM food_entries WHERE user_id = ? AND date BETWEEN ?::date AND ?::date
             GROUP BY meal',
            $bindings,
        ));
        usort($labels, $byMeal);

        $days = array_map(fn (\stdClass $row) => [
            'date' => (string) $row->day,
            'meal' => (string) $row->meal,
            'label' => Meal::from((string) $row->meal)->label(),
            'kcal' => round((float) $row->kcal, 2),
        ], DB::select(
            'SELECT date AS day, meal, SUM('.self::KCAL.') AS kcal
             FROM food_entries WHERE user_id = ? AND date BETWEEN ?::date AND ?::date
             GROUP BY date, meal
             ORDER BY date',
            $bindings,
        ));
        usort($days, fn (array $a, array $b) => [$a['date'], $order[$a['meal']] ?? 99] <=> [$b['date'], $order[$b['meal']] ?? 99]);

        return ['labels' => $labels, 'days' => $days];
    }

    /**
     * @return list<array{month: string, total_kcal: float, tracked_days: int, avg_per_tracked_day: float}>
     */
    public function months(User $user, StatsPeriod $period): array
    {
        $rows = DB::select(
            'SELECT TO_CHAR(date_trunc(\'month\', date), \'YYYY-MM\') AS month,
                    SUM('.self::KCAL.') AS total_kcal, COUNT(DISTINCT date) AS tracked_days
             FROM food_entries WHERE user_id = ? AND date BETWEEN ?::date AND ?::date
             GROUP BY 1 ORDER BY 1',
            [$user->id, $period->from->toDateString(), $period->to->toDateString()],
        );

        return array_values(array_map(fn (\stdClass $row) => [
            'month' => (string) $row->month,
            'total_kcal' => round((float) $row->total_kcal, 2),
            'tracked_days' => (int) $row->tracked_days,
            'avg_per_tracked_day' => round((float) $row->total_kcal / max(1, (int) $row->tracked_days), 1),
        ], $rows));
    }
}
