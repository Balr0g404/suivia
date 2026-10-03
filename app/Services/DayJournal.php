<?php

namespace App\Services;

use App\Models\FoodEntry;
use App\Models\User;
use Carbon\CarbonInterface;

class DayJournal
{
    private const MACROS = ['protein', 'carbs', 'fat'];

    public function __construct(private readonly BudgetResolver $budgets) {}

    /**
     * @return array{groups: list<array<string, mixed>>, totals: array<string, mixed>, budget: array<string, mixed>}
     */
    public function forDate(User $user, CarbonInterface $date): array
    {
        $entries = array_values(FoodEntry::query()
            ->withoutGlobalScopes()
            ->where('user_id', $user->id)
            ->where('date', $date->toDateString())
            ->orderByRaw('eaten_at asc nulls last')
            ->orderBy('id')
            ->get()
            ->map(fn (FoodEntry $entry) => $this->serialise($entry))
            ->all());

        $totals = $this->totals($entries);

        return [
            'groups' => $this->groups($entries),
            'totals' => $totals,
            'budget' => BudgetGauge::summarize($totals['kcal'], $this->budgets->forDate($user, $date)),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serialise(FoodEntry $entry): array
    {
        $nutrition = NutritionCalculator::forEntry($entry);

        return [
            'id' => $entry->id,
            'name' => $entry->name,
            'label' => $entry->label,
            'eaten_at' => $entry->eaten_at === null ? null : substr($entry->eaten_at, 0, 5),
            'quantity_g' => (float) $entry->quantity_g,
            'kcal_per_100g' => (float) $entry->kcal_per_100g,
            'protein_per_100g' => self::number($entry->protein_per_100g),
            'carbs_per_100g' => self::number($entry->carbs_per_100g),
            'fat_per_100g' => self::number($entry->fat_per_100g),
            'food_id' => $entry->food_id,
            'kcal' => $nutrition['kcal'],
            'protein' => $nutrition['protein'],
            'carbs' => $nutrition['carbs'],
            'fat' => $nutrition['fat'],
        ];
    }

    private static function number(?string $value): ?float
    {
        return $value === null ? null : (float) $value;
    }

    /**
     * @param  list<array<string, mixed>>  $entries
     * @return list<array{label: ?string, entries: list<array<string, mixed>>}>
     */
    private function groups(array $entries): array
    {
        $labelled = [];
        $unlabelled = [];

        foreach ($entries as $entry) {
            if ($entry['label'] === null) {
                $unlabelled[] = $entry;
            } else {
                $labelled[$entry['label']][] = $entry;
            }
        }

        $groups = [];
        foreach ($labelled as $label => $items) {
            $groups[] = ['label' => (string) $label, 'entries' => $items];
        }
        if ($unlabelled !== []) {
            $groups[] = ['label' => null, 'entries' => $unlabelled];
        }

        return $groups;
    }

    /**
     * @param  list<array<string, mixed>>  $entries
     * @return array<string, mixed>
     */
    private function totals(array $entries): array
    {
        $totals = [
            'kcal' => round((float) array_sum(array_column($entries, 'kcal')), 2),
            'entries_count' => count($entries),
        ];

        foreach (self::MACROS as $macro) {
            $values = array_filter(array_column($entries, $macro), fn ($value) => $value !== null);
            $counted = count($values);

            $totals[$macro] = [
                'total' => $counted === 0 ? null : round((float) array_sum($values), 2),
                'counted' => $counted,
                'partial' => $counted > 0 && $counted < count($entries),
            ];
        }

        return $totals;
    }
}
