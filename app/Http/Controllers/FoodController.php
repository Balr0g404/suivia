<?php

namespace App\Http\Controllers;

use App\Contracts\ProductSource;
use App\Enums\Nutrient;
use App\Http\Requests\SaveFoodRequest;
use App\Models\Food;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class FoodController extends Controller
{
    public function index(Request $request): Response
    {
        $q = trim((string) $request->query('q', ''));

        $foods = $this->matching($request, $q)
            ->orderBy('name')
            ->limit(500)
            ->get()
            ->map(fn (Food $food) => $this->serialise($food))
            ->all();

        return Inertia::render('foods/index', ['foods' => $foods, 'q' => $q]);
    }

    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));

        $foods = $this->matching($request, $q)
            ->orderByRaw('last_used_at desc nulls last')
            ->orderBy('name')
            ->limit(8)
            ->get()
            ->map(fn (Food $food) => $this->serialise($food))
            ->all();

        return response()->json($foods);
    }

    public function barcode(Request $request, ProductSource $source, string $barcode): JsonResponse
    {
        $food = $request->user()->foods()->where('barcode', $barcode)->first();

        // Open Food Facts is prepared, not used: the suggestion stays null until the feature is switched on.
        $suggestion = $food === null && config('services.openfoodfacts.enabled')
            ? $source->findByBarcode($barcode)
            : null;

        return response()->json(['food' => $food === null ? null : $this->serialise($food), 'suggestion' => $suggestion]);
    }

    public function store(SaveFoodRequest $request): RedirectResponse
    {
        Gate::authorize('create', Food::class);

        $food = Food::create($request->foodData());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Aliment ajouté.')]);
        Inertia::flash('food', $this->serialise($food->refresh()));

        return redirect()->back(fallback: route('foods.index'));
    }

    public function update(SaveFoodRequest $request, Food $food): RedirectResponse
    {
        Gate::authorize('update', $food);

        $food->update($request->foodData());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Aliment modifié.')]);

        return redirect()->back(fallback: route('foods.index'));
    }

    public function destroy(Food $food): RedirectResponse
    {
        Gate::authorize('delete', $food);

        $food->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Aliment supprimé.')]);

        return to_route('foods.index');
    }

    /**
     * @return Builder<Food>
     */
    private function matching(Request $request, string $q): Builder
    {
        return $request->user()->foods()->getQuery()
            ->when($q !== '', fn (Builder $query) => $query->where(function (Builder $query) use ($q) {
                $like = '%'.addcslashes($q, '%_\\').'%';

                $query->where('name', 'ilike', $like)
                    ->orWhere('brand', 'ilike', $like)
                    ->orWhere('barcode', $q);
            }));
    }

    /**
     * @return array<string, mixed>
     */
    private function serialise(Food $food): array
    {
        $number = fn (?string $value) => $value === null ? null : (float) $value;

        $row = [
            'id' => $food->id,
            'name' => $food->name,
            'brand' => $food->brand,
            'barcode' => $food->barcode,
            'source' => $food->source,
            'kcal_per_100g' => (float) $food->kcal_per_100g,
        ];

        foreach (Nutrient::columns() as $column) {
            $row[$column] = $number($food->{$column});
        }

        return $row;
    }
}
