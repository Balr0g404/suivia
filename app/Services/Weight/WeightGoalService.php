<?php

namespace App\Services\Weight;

use App\Models\User;
use App\Models\WeightGoal;
use App\Support\CalendarDay;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class WeightGoalService
{
    public function active(User $user): ?WeightGoal
    {
        return WeightGoal::query()->withoutGlobalScopes()
            ->where('user_id', $user->id)->where('is_active', true)->first();
    }

    public function create(User $user, float $target, ?string $targetDate, float $startWeight): WeightGoal
    {
        return DB::transaction(function () use ($user, $target, $targetDate, $startWeight): WeightGoal {
            WeightGoal::query()->withoutGlobalScopes()
                ->where('user_id', $user->id)->where('is_active', true)->update(['is_active' => false]);

            return $user->weightGoals()->create([
                'target_weight_kg' => $target,
                'start_weight_kg' => $startWeight,
                'start_date' => CalendarDay::today()->toDateString(),
                'target_date' => $targetDate,
                'achieved_at' => null,
                'is_active' => true,
            ]);
        });
    }

    public function deactivate(User $user): void
    {
        WeightGoal::query()->withoutGlobalScopes()
            ->where('user_id', $user->id)->where('is_active', true)->update(['is_active' => false]);
    }

    /** Mirrors the "reached" state of the active goal into achieved_at. */
    public function syncAchievement(User $user): void
    {
        $goal = $this->active($user);
        $latest = DB::table('weight_entries')->where('user_id', $user->id)->orderByDesc('date')->value('weight_kg');

        if ($goal === null || $latest === null) {
            return;
        }

        $reached = $this->reached((float) $goal->start_weight_kg, (float) $goal->target_weight_kg, (float) $latest);

        if ($reached && $goal->achieved_at === null) {
            $goal->forceFill(['achieved_at' => now()])->save();
        } elseif (! $reached && $goal->achieved_at !== null) {
            $goal->forceFill(['achieved_at' => null])->save();
        }
    }

    /**
     * @return array{id: int, direction: string, start_kg: float, start_date: string, target_kg: float, target_date: ?string, current_kg: float, progress_percent: int, remaining_kg: float, achieved: bool, achieved_at: ?string, days_left: ?int, required_pace_kg_per_week: ?float, overdue: bool}
     */
    public function progress(WeightGoal $goal, ?float $current, CarbonImmutable $today): array
    {
        $start = round((float) $goal->start_weight_kg, 1);
        $target = round((float) $goal->target_weight_kg, 1);
        $now = $current ?? $start;

        $achieved = $this->reached($start, $target, $now);
        $span = $start - $target;
        $percent = $span == 0.0 ? 0 : (int) round(max(0.0, min(1.0, ($start - $now) / $span)) * 100);

        $daysLeft = $goal->target_date === null
            ? null
            : (int) $today->diffInDays(CarbonImmutable::parse($goal->target_date->toDateString()), false);
        $overdue = $daysLeft !== null && $daysLeft <= 0 && ! $achieved;
        $pace = $achieved || $daysLeft === null || $daysLeft <= 0
            ? null
            : round(abs($now - $target) / ($daysLeft / 7), 2);

        return [
            'id' => $goal->id,
            'direction' => $target < $start ? 'loss' : 'gain',
            'start_kg' => $start,
            'start_date' => $goal->start_date->toDateString(),
            'target_kg' => $target,
            'target_date' => $goal->target_date?->toDateString(),
            'current_kg' => round($now, 1),
            'progress_percent' => $percent,
            'remaining_kg' => $achieved ? 0.0 : round(abs($now - $target), 1),
            'achieved' => $achieved,
            'achieved_at' => $goal->achieved_at?->toIso8601String(),
            'days_left' => $daysLeft,
            'required_pace_kg_per_week' => $pace,
            'overdue' => $overdue,
        ];
    }

    private function reached(float $start, float $target, float $current): bool
    {
        return $target < $start ? $current <= $target : $current >= $target;
    }
}
