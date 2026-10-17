<?php

namespace App\Services\Import;

final readonly class ImportReport
{
    /**
     * @param  list<Rejection>  $rejections
     * @param  list<list<string>>  $variants
     */
    public function __construct(
        public int $linesRead,
        public int $imported,
        public int $alreadyPresent,
        public array $rejections,
        public int $foodsCreated,
        public int $foodsLinked,
        public array $variants,
        public bool $dryRun,
    ) {}
}
