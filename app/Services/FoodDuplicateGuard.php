<?php

namespace App\Services;

use App\Enums\Nutrient;
use App\Models\Food;
use App\Models\User;

class FoodDuplicateGuard
{
    public function barcodeOwner(User $user, ?string $barcode, ?int $ignoreFoodId = null): ?Food
    {
        if ($barcode === null || $barcode === '') {
            return null;
        }

        return $user->foods()->where('barcode', $barcode)
            ->when($ignoreFoodId !== null, fn ($query) => $query->whereKeyNot($ignoreFoodId))
            ->first();
    }

    /**
     * Another food of the user with exactly the same kcal and nutrients (null equals null),
     * only when at least one nutrient besides kcal is filled in.
     *
     * @param  array<string, mixed>  $values  Per-100g values keyed by column name.
     */
    public function identicalTable(User $user, array $values, ?int $ignoreFoodId = null): ?Food
    {
        $columns = ['kcal_per_100g', ...Nutrient::columns()];

        if (collect(Nutrient::columns())->every(fn (string $column) => ($values[$column] ?? null) === null || $values[$column] === '')) {
            return null;
        }

        $query = $user->foods()->when($ignoreFoodId !== null, fn ($q) => $q->whereKeyNot($ignoreFoodId));

        foreach ($columns as $column) {
            $value = $values[$column] ?? null;

            if ($value === null || $value === '') {
                $query->whereNull($column);
            } else {
                $query->where($column, round((float) $value, 2));
            }
        }

        return $query->first();
    }
}
