<?php

namespace App\Services\Import;

final readonly class Rejection
{
    public function __construct(public int $line, public string $reason) {}
}
