<?php

namespace App\Services\Transit;

use App\Models\TransitExcludedDay;
use App\Models\User;
use App\Services\Stats\StatsPeriod;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class TransitStatsQuery
{
    /**
     * One row per tracked day (a day key carrying at least one event), ascending.
     * The days the user excluded are left out, along with the night that follows them.
     *
     * @return list<array{date: string, voids: int, nocturias: int, urgent_episodes: int, urgency_sum: int, leaks: int, stools: int, bristol_sum: int, normal_stools: int, urgent_stools: int, pain_stools: int, blood_stools: int, day_interval: ?float, night_interval: ?float}>
     */
    public function days(User $user, StatsPeriod $period): array
    {
        $timezone = (string) config('app.timezone');
        $from = $period->from->toDateString();
        $to = $period->to->toDateString();
        $low = Carbon::parse($from, $timezone)->subDay()->utc()->format('Y-m-d\TH:i:s\Z');
        $high = Carbon::parse($to, $timezone)->addDays(2)->utc()->format('Y-m-d\TH:i:s\Z');

        $rows = DB::select(
            "WITH ev AS (
                SELECT type, asleep, urgency_level, leak, bristol, stool_urgent, straining_or_pain, blood, occurred_at,
                       CASE WHEN type = 'void' AND asleep
                            THEN ((occurred_at AT TIME ZONE ?) - interval '12 hours')::date
                            ELSE (occurred_at AT TIME ZONE ?)::date END AS day_key
                FROM transit_events
                WHERE user_id = ? AND occurred_at >= ?::timestamptz AND occurred_at < ?::timestamptz
            ), win AS (
                SELECT * FROM ev WHERE day_key BETWEEN ?::date AND ?::date
                    AND day_key NOT IN (SELECT date FROM transit_excluded_days WHERE user_id = ?)
            ), awake AS (
                SELECT day_key, EXTRACT(EPOCH FROM occurred_at - LAG(occurred_at) OVER (PARTITION BY day_key ORDER BY occurred_at)) / 60.0 AS gap
                FROM win WHERE type = 'void' AND NOT asleep
            ), night AS (
                SELECT day_key, EXTRACT(EPOCH FROM occurred_at - LAG(occurred_at) OVER (PARTITION BY day_key ORDER BY occurred_at)) / 60.0 AS gap
                FROM win WHERE type = 'void' AND asleep
            ), day_gaps AS (
                SELECT day_key, AVG(gap) AS avg_gap FROM awake WHERE gap IS NOT NULL GROUP BY day_key
            ), night_gaps AS (
                SELECT day_key, AVG(gap) AS avg_gap FROM night WHERE gap IS NOT NULL GROUP BY day_key
            ), agg AS (
                SELECT day_key,
                    COUNT(*) FILTER (WHERE type = 'void') AS voids,
                    COUNT(*) FILTER (WHERE type = 'void' AND asleep) AS nocturias,
                    COUNT(*) FILTER (WHERE type = 'void' AND urgency_level >= 3) AS urgent_episodes,
                    COALESCE(SUM(urgency_level) FILTER (WHERE type = 'void'), 0) AS urgency_sum,
                    COUNT(*) FILTER (WHERE type = 'void' AND leak) AS leaks,
                    COUNT(*) FILTER (WHERE type = 'stool') AS stools,
                    COALESCE(SUM(bristol) FILTER (WHERE type = 'stool'), 0) AS bristol_sum,
                    COUNT(*) FILTER (WHERE type = 'stool' AND bristol IN (3, 4)) AS normal_stools,
                    COUNT(*) FILTER (WHERE type = 'stool' AND stool_urgent) AS urgent_stools,
                    COUNT(*) FILTER (WHERE type = 'stool' AND straining_or_pain) AS pain_stools,
                    COUNT(*) FILTER (WHERE type = 'stool' AND blood) AS blood_stools
                FROM win GROUP BY day_key
            )
            SELECT agg.*, day_gaps.avg_gap AS day_interval, night_gaps.avg_gap AS night_interval
            FROM agg
            LEFT JOIN day_gaps ON day_gaps.day_key = agg.day_key
            LEFT JOIN night_gaps ON night_gaps.day_key = agg.day_key
            ORDER BY agg.day_key",
            [$timezone, $timezone, $user->id, $low, $high, $from, $to, $user->id],
        );

        return array_values(array_map(fn (\stdClass $row) => [
            'date' => (string) $row->day_key,
            'voids' => (int) $row->voids,
            'nocturias' => (int) $row->nocturias,
            'urgent_episodes' => (int) $row->urgent_episodes,
            'urgency_sum' => (int) $row->urgency_sum,
            'leaks' => (int) $row->leaks,
            'stools' => (int) $row->stools,
            'bristol_sum' => (int) $row->bristol_sum,
            'normal_stools' => (int) $row->normal_stools,
            'urgent_stools' => (int) $row->urgent_stools,
            'pain_stools' => (int) $row->pain_stools,
            'blood_stools' => (int) $row->blood_stools,
            'day_interval' => $row->day_interval === null ? null : round((float) $row->day_interval, 2),
            'night_interval' => $row->night_interval === null ? null : round((float) $row->night_interval, 2),
        ], $rows));
    }

    /**
     * Days of the window the user keeps out of the statistics, ascending.
     *
     * @return list<string>
     */
    public function excludedDates(User $user, StatsPeriod $period): array
    {
        return array_values($user->transitExcludedDays()
            ->whereBetween('date', [$period->from->toDateString(), $period->to->toDateString()])
            ->orderBy('date')
            ->get()
            ->map(fn (TransitExcludedDay $day) => $day->date->toDateString())
            ->all());
    }

    /**
     * One row per calendar day of the window.
     *
     * @param  list<array<string, mixed>>  $days
     * @param  list<string>  $excluded
     * @return list<array{date: string, tracked: bool, excluded: bool, voids: int, nocturias: int, stools: int}>
     */
    public function series(array $days, StatsPeriod $period, array $excluded = []): array
    {
        $byDate = array_column($days, null, 'date');
        $series = [];

        for ($day = $period->from; $day->lessThanOrEqualTo($period->to); $day = $day->addDay()) {
            $date = $day->toDateString();
            $row = $byDate[$date] ?? null;

            $series[] = [
                'date' => $date,
                'tracked' => $row !== null,
                'excluded' => in_array($date, $excluded, true),
                'voids' => $row['voids'] ?? 0,
                'nocturias' => $row['nocturias'] ?? 0,
                'stools' => $row['stools'] ?? 0,
            ];
        }

        return $series;
    }

    /**
     * @param  list<array<string, mixed>>  $days  tracked days only
     * @return array<string, mixed>
     */
    public function summary(array $days, int $windowDays, int $excludedDays = 0): array
    {
        $tracked = count($days);
        $sum = fn (string $key): int => (int) array_sum(array_column($days, $key));

        $voids = $sum('voids');
        $stools = $sum('stools');
        $dayGaps = array_values(array_filter(array_column($days, 'day_interval'), fn ($v) => $v !== null));
        $nightGaps = array_values(array_filter(array_column($days, 'night_interval'), fn ($v) => $v !== null));

        $perDay = fn (int $total): ?float => $tracked === 0 ? null : round($total / $tracked, 1);
        $share = fn (string $key): ?float => $stools === 0 ? null : round($sum($key) / $stools * 100, 1);
        $mean = fn (array $values): ?float => $values === [] ? null : round(array_sum($values) / count($values), 1);

        return [
            'window_days' => $windowDays,
            'tracked_days' => $tracked,
            'excluded_days' => $excludedDays,
            'untracked_days' => $windowDays - $tracked - $excludedDays,
            'voids' => ['total' => $voids, 'avg' => $perDay($voids), 'sd' => $this->deviation(array_column($days, 'voids'))],
            'stools' => ['total' => $stools, 'avg' => $perDay($stools), 'sd' => $this->deviation(array_column($days, 'stools'))],
            'nocturias_avg' => $perDay($sum('nocturias')),
            'urgent_episodes_avg' => $perDay($sum('urgent_episodes')),
            'leaks_avg' => $perDay($sum('leaks')),
            'urgency_avg' => $voids === 0 ? null : round($sum('urgency_sum') / $voids, 1),
            'day_interval_min' => $mean($dayGaps),
            'night_interval_min' => $mean($nightGaps),
            'bristol_avg' => $stools === 0 ? null : round($sum('bristol_sum') / $stools, 1),
            'normal_share' => $share('normal_stools'),
            'urgent_share' => $share('urgent_stools'),
            'pain_share' => $share('pain_stools'),
            'blood_share' => $share('blood_stools'),
        ];
    }

    /**
     * Sample standard deviation, null below two values.
     *
     * @param  array<int, int|float>  $values
     */
    private function deviation(array $values): ?float
    {
        $count = count($values);

        if ($count < 2) {
            return null;
        }

        $mean = array_sum($values) / $count;
        $squares = array_sum(array_map(fn ($v) => ($v - $mean) ** 2, $values));

        return round(sqrt($squares / ($count - 1)), 1);
    }
}
