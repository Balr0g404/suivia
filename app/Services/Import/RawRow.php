<?php

namespace App\Services\Import;

final readonly class RawRow
{
    public function __construct(
        public int $line,
        public mixed $name,
        public mixed $quantity,
        public mixed $kcal,
        public mixed $date,
        public mixed $label,
        public ?string $error,
    ) {}
}
