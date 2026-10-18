<?php

namespace App\Services;

use App\Models\Treatment;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

class TreatmentSchedule
{
    /**
     * Whether the treatment has planned intakes on this calendar day.
     */
    public function occursOn(Treatment $treatment, CarbonInterface $day): bool
    {
        if ($treatment->paused || $treatment->archived_at !== null || $treatment->schedule === 'as_needed') {
            return false;
        }

        $date = $day->format('Y-m-d');

        if ($date < $treatment->starts_on->format('Y-m-d')) {
            return false;
        }

        if ($treatment->ends_on !== null && $date > $treatment->ends_on->format('Y-m-d')) {
            return false;
        }

        return match ($treatment->schedule) {
            'weekdays' => in_array((int) $day->format('N'), array_map('intval', $treatment->weekdays ?? []), true),
            'interval' => $this->daysSinceStart($treatment, $date) % max(1, (int) $treatment->interval_days) === 0,
            default => true,
        };
    }

    private function daysSinceStart(Treatment $treatment, string $date): int
    {
        $start = CarbonImmutable::createFromFormat('!Y-m-d', $treatment->starts_on->format('Y-m-d'), 'UTC');
        $day = CarbonImmutable::createFromFormat('!Y-m-d', $date, 'UTC');

        return (int) round($start->diffInDays($day));
    }
}
