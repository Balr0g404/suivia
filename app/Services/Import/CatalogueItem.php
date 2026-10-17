<?php

namespace App\Services\Import;

final readonly class CatalogueItem
{
    public function __construct(
        public string $name,
        public float $kcalPer100g,
        public string $lastUsed,
    ) {}
}
