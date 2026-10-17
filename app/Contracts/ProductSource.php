<?php

namespace App\Contracts;

interface ProductSource
{
    /**
     * Food fields (as accepted when creating a food) for a barcode, or null when the product is unknown.
     *
     * @return array<string, mixed>|null
     */
    public function findByBarcode(string $barcode): ?array;
}
