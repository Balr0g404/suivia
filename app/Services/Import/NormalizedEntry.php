<?php

namespace App\Services\Import;

final readonly class NormalizedEntry
{
    public function __construct(
        public int $line,
        public string $name,
        public float $quantity,
        public float $kcalPer100g,
        public string $date,
        public ?string $label,
    ) {}
}
