<?php

namespace App\Services;

use App\Enums\Nutrient;
use App\Models\NutrientGoal;
use App\Models\User;

class GoalProgress
{
    /**
     * Progress of the day's totals against the user's nutrient goals (goals only, in nutrient order).
     *
     * A partial total is a lower bound: it can prove a cap exceeded or a minimum reached, never the opposite.
     *
     * @param  array<string, mixed>  $totals  DayJournal totals, one {total, counted, partial} per nutrient.
     * @return list<array{nutrient: string, label: string, type: string, goal_g: float, total_g: ?float, partial: bool, ratio: ?float, state: string}>
     */
    public function forDay(User $user, array $totals): array
    {
        $goals = NutrientGoal::query()->withoutGlobalScopes()->where('user_id', $user->id)->get()->keyBy('nutrient');
        $progress = [];

        foreach (Nutrient::cases() as $nutrient) {
            $goal = $goals->get($nutrient->value);

            if ($goal === null) {
                continue;
            }

            $total = $totals[$nutrient->value]['total'] ?? null;
            $partial = (bool) ($totals[$nutrient->value]['partial'] ?? false);
            $goalG = (float) $goal->amount_g;
            $exact = $total === null ? null : $total / $goalG;

            $progress[] = [
                'nutrient' => $nutrient->value,
                'label' => $nutrient->label(),
                'type' => $goal->type,
                'goal_g' => $goalG,
                'total_g' => $total === null ? null : (float) $total,
                'partial' => $partial,
                'ratio' => $exact === null ? null : round($exact, 2),
                'state' => $this->state($goal->type, $exact, $partial),
            ];
        }

        return $progress;
    }

    private function state(string $type, ?float $ratio, bool $partial): string
    {
        if ($ratio === null) {
            return 'unknown';
        }

        if ($partial) {
            return match (true) {
                $type === 'max' && $ratio > 1 => 'over',
                $type === 'min' && $ratio >= 1 => 'reached',
                default => 'unknown',
            };
        }

        return match ($type) {
            'max' => match (true) {
                $ratio > 1 => 'over',
                $ratio >= 0.9 => 'near',
                default => 'under',
            },
            'min' => $ratio >= 1 ? 'reached' : 'under',
            default => match (true) {
                $ratio > 1.1 => 'over',
                $ratio >= 0.9 => 'near',
                default => 'under',
            },
        };
    }
}
