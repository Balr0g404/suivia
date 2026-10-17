<?php

namespace App\Services\OpenFoodFacts;

use App\Contracts\ProductSource;

/**
 * Open Food Facts is prepared but not used: this source knows nothing and never touches the network.
 */
class NullProductSource implements ProductSource
{
    public function findByBarcode(string $barcode): ?array
    {
        return null;
    }
}
