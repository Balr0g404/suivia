<?php

namespace App\Services\Import;

use Illuminate\Support\Str;

class CatalogueBuilder
{
    /**
     * @param  list<NormalizedEntry>  $entries
     * @return array<string, CatalogueItem>
     */
    public function build(array $entries): array
    {
        $groups = [];
        foreach ($entries as $entry) {
            $groups[mb_strtolower($entry->name)][] = $entry;
        }

        $items = [];
        foreach ($groups as $key => $group) {
            $items[(string) $key] = new CatalogueItem(
                $this->spelling($group),
                $this->median(array_map(fn (NormalizedEntry $e) => $e->kcalPer100g, $group)),
                max(array_map(fn (NormalizedEntry $e) => $e->date, $group)),
            );
        }

        return $items;
    }

    /**
     * @param  array<string, CatalogueItem>  $items
     * @return list<list<string>>
     */
    public function nearVariants(array $items): array
    {
        $groups = [];
        foreach ($items as $item) {
            $groups[$this->matchKey($item->name)][] = $item->name;
        }

        $variants = [];
        foreach ($groups as $names) {
            if (count($names) > 1) {
                sort($names);
                $variants[] = array_values($names);
            }
        }

        return $variants;
    }

    /**
     * @param  non-empty-list<NormalizedEntry>  $group
     */
    private function spelling(array $group): string
    {
        $counts = [];
        foreach ($group as $entry) {
            $counts[$entry->name] = ($counts[$entry->name] ?? 0) + 1;
        }

        $best = null;
        $bestCount = 0;
        foreach ($counts as $name => $count) {
            if ($count > $bestCount) {
                $best = (string) $name;
                $bestCount = $count;
            }
        }

        return (string) $best;
    }

    /**
     * @param  non-empty-list<float>  $values
     */
    private function median(array $values): float
    {
        sort($values);
        $count = count($values);
        $middle = intdiv($count, 2);

        $median = $count % 2 === 1 ? $values[$middle] : ($values[$middle - 1] + $values[$middle]) / 2;

        return round($median, 2);
    }

    private function matchKey(string $name): string
    {
        $ascii = strtolower(Str::ascii($name));

        return rtrim((string) preg_replace('/[^a-z0-9]+/', '', $ascii), 's');
    }
}
