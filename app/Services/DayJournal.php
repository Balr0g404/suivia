<?php

namespace App\Services;

use App\Enums\Meal;
use App\Enums\Nutrient;
use App\Models\FoodEntry;
use App\Models\User;
use Carbon\CarbonInterface;

class DayJournal
{
    public function __construct(
        private readonly BudgetResolver $budgets,
        private readonly GoalProgress $goals,
    ) {}

    /**
     * @return array{groups: list<array<string, mixed>>, totals: array<string, mixed>, goals: list<array<string, mixed>>, budget: array<string, mixed>}
     */
    public function forDate(User $user, CarbonInterface $date): array
    {
        $entries = array_values(FoodEntry::query()
            ->withoutGlobalScopes()
            ->where('user_id', $user->id)
            ->where('date', $date->toDateString())
            ->orderByRaw('eaten_at asc nulls last')
            ->orderBy('id')
            ->with(['food' => fn ($query) => $query->withoutGlobalScopes()])
            ->get()
            ->map(fn (FoodEntry $entry) => $this->serialise($entry))
            ->all());

        $totals = $this->totals($entries);

        return [
            'groups' => $this->groups($entries),
            'totals' => $totals,
            'goals' => $this->goals->forDay($user, $totals),
            'budget' => BudgetGauge::summarize($totals['kcal'], $this->budgets->forDate($user, $date)),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serialise(FoodEntry $entry): array
    {
        $nutrition = NutritionCalculator::forEntry($entry);

        $row = [
            'id' => $entry->id,
            'name' => $entry->name,
            'brand' => $entry->food?->brand,
            'meal' => $entry->meal->value,
            'emotion' => $entry->emotion?->value,
            'emotion_comment' => $entry->emotion_comment,
            'eaten_at' => $entry->eaten_at === null ? null : substr($entry->eaten_at, 0, 5),
            'quantity_g' => (float) $entry->quantity_g,
            'kcal_per_100g' => (float) $entry->kcal_per_100g,
            'food_id' => $entry->food_id,
            'kcal' => $nutrition['kcal'],
        ];

        foreach (Nutrient::cases() as $nutrient) {
            $row[$nutrient->column()] = self::number($entry->{$nutrient->column()});
            $row[$nutrient->value] = $nutrition[$nutrient->value];
        }

        return $row;
    }

    private static function number(?string $value): ?float
    {
        return $value === null ? null : (float) $value;
    }

    /**
     * Non-empty meals in day order.
     *
     * @param  list<array<string, mixed>>  $entries
     * @return list<array{meal: string, label: string, entries: list<array<string, mixed>>}>
     */
    private function groups(array $entries): array
    {
        $groups = [];

        foreach (Meal::cases() as $meal) {
            $items = array_values(array_filter($entries, fn (array $entry) => $entry['meal'] === $meal->value));

            if ($items !== []) {
                $groups[] = ['meal' => $meal->value, 'label' => $meal->label(), 'entries' => $items];
            }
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

        foreach (Nutrient::cases() as $nutrient) {
            $values = array_filter(array_column($entries, $nutrient->value), fn ($value) => $value !== null);
            $counted = count($values);

            $totals[$nutrient->value] = [
                'total' => $counted === 0 ? null : round((float) array_sum($values), 2),
                'counted' => $counted,
                'partial' => $counted > 0 && $counted < count($entries),
            ];
        }

        return $totals;
    }
}
