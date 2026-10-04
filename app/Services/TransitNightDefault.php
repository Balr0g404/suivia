<?php

namespace App\Services;

use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;

class TransitNightDefault
{
    public function isAsleepByDefault(User $user, CarbonInterface $at): bool
    {
        $local = Carbon::instance($at)->setTimezone((string) config('app.timezone'));
        $time = $local->hour * 60 + $local->minute;

        $start = self::minutes((string) $user->night_starts_at);
        $end = self::minutes((string) $user->night_ends_at);

        if ($start === $end) {
            return false;
        }

        return $start < $end
            ? $time >= $start && $time < $end
            : $time >= $start || $time < $end;
    }

    private static function minutes(string $time): int
    {
        [$hours, $minutes] = array_map('intval', explode(':', $time));

        return $hours * 60 + $minutes;
    }
}
