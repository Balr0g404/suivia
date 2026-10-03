<?php

namespace App\Services;

class BudgetGauge
{
    /**
     * @return array{kcal: ?int, consumed: float, remaining: ?float, ratio: ?float, status: string}
     */
    public static function summarize(float $consumed, ?int $budget): array
    {
        if ($budget === null) {
            return ['kcal' => null, 'consumed' => $consumed, 'remaining' => null, 'ratio' => null, 'status' => 'none'];
        }

        // Integer-friendly comparisons avoid float surprises at the 90 % boundary.
        $status = match (true) {
            $consumed * 10 <= $budget * 9 => 'under',
            $consumed <= $budget => 'near',
            default => 'over',
        };

        return [
            'kcal' => $budget,
            'consumed' => $consumed,
            'remaining' => (float) ($budget - $consumed),
            'ratio' => $budget > 0 ? $consumed / $budget : null,
            'status' => $status,
        ];
    }
}
