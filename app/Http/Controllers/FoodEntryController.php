<?php

namespace App\Http\Controllers;

use App\Enums\Module;
use App\Http\Requests\DuplicateFoodEntryRequest;
use App\Http\Requests\SaveFoodEntryRequest;
use App\Models\FoodEntry;
use App\Services\FoodCatalogue;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class FoodEntryController extends Controller
{
    public function store(SaveFoodEntryRequest $request, FoodCatalogue $catalogue): RedirectResponse
    {
        Gate::authorize('create', FoodEntry::class);

        $entry = FoodEntry::create($this->entryData($request, $catalogue));
        $catalogue->recordUse($request->user(), $entry->food_id);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Entrée ajoutée.')]);

        return to_route('journal.show', $entry->date->toDateString());
    }

    public function update(SaveFoodEntryRequest $request, FoodEntry $entry, FoodCatalogue $catalogue): RedirectResponse
    {
        Gate::authorize('update', $entry);

        $entry->update($this->entryData($request, $catalogue));
        $catalogue->recordUse($request->user(), $entry->food_id);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Entrée modifiée.')]);

        return to_route('journal.show', $entry->date->toDateString());
    }

    public function destroy(FoodEntry $entry): RedirectResponse
    {
        Gate::authorize('delete', $entry);

        $date = $entry->date->toDateString();
        $entry->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Entrée supprimée.')]);

        return to_route('journal.show', $date);
    }

    public function duplicate(DuplicateFoodEntryRequest $request, FoodEntry $entry, FoodCatalogue $catalogue): RedirectResponse
    {
        Gate::authorize('view', $entry);
        Gate::authorize('create', FoodEntry::class);

        // A feeling belongs to the meal it was noted on, not to its copy.
        $copy = $entry->replicate(['emotion', 'emotion_comment']);
        $copy->date = $request->validated('date') ?? now()->toDateString();
        $copy->save();

        $catalogue->recordUse($request->user(), $copy->food_id);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Entrée dupliquée.')]);

        return to_route('journal.show', $copy->date->toDateString());
    }

    /**
     * @return array<string, mixed>
     */
    private function entryData(SaveFoodEntryRequest $request, FoodCatalogue $catalogue): array
    {
        $data = $request->validated();

        if (! $request->user()->hasModule(Module::Emotions)) {
            unset($data['emotion'], $data['emotion_comment']);
        } elseif (empty($data['emotion'])) {
            // A comment belongs to an emotion: no emotion, no comment.
            $data['emotion'] = null;
            $data['emotion_comment'] = null;
        } elseif (($data['emotion_comment'] ?? '') === '') {
            $data['emotion_comment'] = null;
        }

        if (empty($data['food_id'])) {
            unset($data['food_id']);

            return $data;
        }

        $food = $request->user()->foods()->whereKey($data['food_id'])->firstOrFail();

        return [...$data, ...$catalogue->snapshot($food)];
    }
}
