<?php

namespace App\Services\Stats;

use App\Support\CalendarDay;
use Carbon\CarbonImmutable;
use InvalidArgumentException;

final readonly class StatsPeriod
{
    public const KEYS = ['7', '30', '90', '12m', 'custom'];

    public function __construct(
        public string $key,
        public CarbonImmutable $from,
        public CarbonImmutable $to,
    ) {}

    public static function resolve(string $key, ?string $from = null, ?string $to = null, ?CarbonImmutable $today = null): self
    {
        $today = ($today ?? CalendarDay::today())->startOfDay();

        return match ($key) {
            '7', '30', '90' => new self($key, $today->subDays((int) $key - 1), $today),
            '12m' => new self($key, $today->subMonthsNoOverflow(11)->startOfMonth(), $today),
            'custom' => self::custom($from, $to),
            default => throw new InvalidArgumentException("Période inconnue : {$key}"),
        };
    }

    /** Number of calendar days, bounds included. */
    public function days(): int
    {
        return (int) $this->from->diffInDays($this->to) + 1;
    }

    private static function custom(?string $from, ?string $to): self
    {
        $start = self::date($from);
        $end = self::date($to);

        if ($start === null || $end === null || $start->greaterThan($end)) {
            throw new InvalidArgumentException('Période personnalisée incomplète ou incohérente.');
        }

        return new self('custom', $start, $end);
    }

    private static function date(?string $value): ?CarbonImmutable
    {
        if ($value === null) {
            return null;
        }

        $parsed = CarbonImmutable::createFromFormat('!Y-m-d', $value);

        return $parsed instanceof CarbonImmutable && $parsed->format('Y-m-d') === $value ? $parsed : null;
    }
}
