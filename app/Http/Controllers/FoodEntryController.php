<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveFoodEntryRequest;
use App\Models\FoodEntry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class FoodEntryController extends Controller
{
    public function store(SaveFoodEntryRequest $request): RedirectResponse
    {
        Gate::authorize('create', FoodEntry::class);

        $entry = FoodEntry::create($request->safe()->except('save_to_catalog'));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Entrée ajoutée.')]);

        return to_route('journal.show', $entry->date->toDateString());
    }

    public function update(SaveFoodEntryRequest $request, FoodEntry $entry): RedirectResponse
    {
        Gate::authorize('update', $entry);

        $entry->update($request->safe()->except('save_to_catalog'));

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
}
