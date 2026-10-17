<?php

namespace App\Services\Stats;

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
}
