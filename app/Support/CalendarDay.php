<?php

namespace App\Support;

use Carbon\CarbonImmutable;

class CalendarDay
{
    public static function today(): CarbonImmutable
    {
        return CarbonImmutable::now()->startOfDay();
    }

    public static function parse(string $date): CarbonImmutable
    {
        $parsed = CarbonImmutable::createFromFormat('!Y-m-d', $date);

        abort_if(! $parsed instanceof CarbonImmutable || $parsed->format('Y-m-d') !== $date, 404);

        return $parsed;
    }
}
