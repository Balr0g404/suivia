<?php

namespace App\Casts;

use Carbon\CarbonInterface;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Stores an exact instant in UTC (timestamptz) and reads it back in the application timezone.
 *
 * @implements CastsAttributes<Carbon, CarbonInterface|string>
 */
class UtcDateTime implements CastsAttributes
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function get(Model $model, string $key, mixed $value, array $attributes): ?Carbon
    {
        if ($value === null) {
            return null;
        }

        return Carbon::parse((string) $value, 'UTC')->setTimezone((string) config('app.timezone'));
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null) {
            return null;
        }

        $instant = $value instanceof CarbonInterface
            ? Carbon::instance($value)
            : Carbon::parse((string) $value, (string) config('app.timezone'));

        return $instant->utc()->format('Y-m-d H:i:s');
    }
}
