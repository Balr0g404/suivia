<?php

namespace App\Services\Import;

use App\Enums\Meal;
use App\Models\Food;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Throwable;

class HistoryImporter
{
    private const BATCH_SIZE = 500;

    public function __construct(
        private readonly SpreadsheetReader $reader,
        private readonly EntryNormalizer $normalizer,
        private readonly CatalogueBuilder $catalogue,
    ) {}

    public function import(User $user, string $path, bool $dryRun = false): ImportReport
    {
        $linesRead = 0;
        $rejections = [];
        $entries = [];

        foreach ($this->reader->rows($path) as $raw) {
            $linesRead++;
            $normalised = $this->normalizer->normalize($raw);

            if ($normalised instanceof Rejection) {
                $rejections[] = $normalised;
            } else {
                $entries[] = $normalised;
            }
        }

        DB::beginTransaction();

        try {
            $report = $this->persist($user, $entries, $linesRead, $rejections, $dryRun);

            if ($dryRun) {
                DB::rollBack();
            } else {
                DB::commit();
            }
        } catch (Throwable $e) {
            DB::rollBack();

            throw $e;
        }

        return $report;
    }

    /**
     * @param  list<NormalizedEntry>  $entries
     * @param  list<Rejection>  $rejections
     */
    private function persist(User $user, array $entries, int $linesRead, array $rejections, bool $dryRun): ImportReport
    {
        $items = $this->catalogue->build($entries);

        $existingFoods = [];
        foreach (Food::query()->withoutGlobalScopes()->where('user_id', $user->id)->orderBy('id')->get() as $food) {
            $existingFoods[mb_strtolower($food->name)] ??= $food;
        }

        $foodIds = [];
        $foodsCreated = 0;
        foreach ($items as $key => $item) {
            if (isset($existingFoods[$key])) {
                $foodIds[$key] = $existingFoods[$key]->id;

                continue;
            }

            $food = $user->foods()->create([
                'name' => $item->name,
                'kcal_per_100g' => $item->kcalPer100g,
                'last_used_at' => Carbon::parse($item->lastUsed)->startOfDay(),
            ]);
            $foodIds[$key] = $food->id;
            $foodsCreated++;
        }

        [$toInsert, $alreadyPresent] = $this->excess($user, $entries);

        $now = now();
        $linkedExisting = [];
        $rows = [];
        foreach ($toInsert as $entry) {
            $key = mb_strtolower($entry->name);

            if (isset($existingFoods[$key])) {
                $linkedExisting[$key] = true;
            }

            $rows[] = [
                'user_id' => $user->id,
                'date' => $entry->date,
                'eaten_at' => null,
                'label' => $entry->label,
                'meal' => Meal::fromLabel($entry->label)->value,
                'name' => $entry->name,
                'quantity_g' => $entry->quantity,
                'kcal_per_100g' => $entry->kcalPer100g,
                'protein_per_100g' => null,
                'carbs_per_100g' => null,
                'fat_per_100g' => null,
                'food_id' => $foodIds[$key],
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        foreach (array_chunk($rows, self::BATCH_SIZE) as $batch) {
            DB::table('food_entries')->insert($batch);
        }

        return new ImportReport(
            $linesRead,
            count($rows),
            $alreadyPresent,
            $rejections,
            $foodsCreated,
            count($linkedExisting),
            $this->catalogue->nearVariants($items),
            $dryRun,
        );
    }

    /**
     * Splits the entries into those to insert (in excess of what the user already has) and a count of the already present ones.
     *
     * @param  list<NormalizedEntry>  $entries
     * @return array{0: list<NormalizedEntry>, 1: int}
     */
    private function excess(User $user, array $entries): array
    {
        if ($entries === []) {
            return [[], 0];
        }

        $dates = array_map(fn (NormalizedEntry $e) => $e->date, $entries);

        $existing = [];
        $stored = DB::table('food_entries')
            ->where('user_id', $user->id)
            ->whereBetween('date', [min($dates), max($dates)])
            ->get(['date', 'name', 'quantity_g', 'meal']);

        foreach ($stored as $row) {
            $key = $this->key((string) $row->date, (string) $row->name, (float) $row->quantity_g, (string) $row->meal);
            $existing[$key] = ($existing[$key] ?? 0) + 1;
        }

        $seen = [];
        $toInsert = [];
        $alreadyPresent = 0;
        foreach ($entries as $entry) {
            $key = $this->key($entry->date, $entry->name, $entry->quantity, Meal::fromLabel($entry->label)->value);
            $seen[$key] = ($seen[$key] ?? 0) + 1;

            if ($seen[$key] <= ($existing[$key] ?? 0)) {
                $alreadyPresent++;
            } else {
                $toInsert[] = $entry;
            }
        }

        return [$toInsert, $alreadyPresent];
    }

    private function key(string $date, string $name, float $quantity, string $meal): string
    {
        return implode('|', [$date, mb_strtolower(trim($name)), number_format($quantity, 2, '.', ''), $meal]);
    }
}
