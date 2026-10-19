<?php

namespace App\Http\Controllers;

use App\Enums\FoodGroup;
use App\Enums\PreferenceKind;
use App\Http\Requests\SaveFoodPreferencesRequest;
use App\Models\FoodPreference;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AssessmentController extends Controller
{
    public function show(Request $request): Response
    {
        $saved = $request->user()->foodPreferences()->get()
            ->groupBy('food_group')
            ->map(fn ($rows) => $rows->pluck('content', 'kind'));

        return Inertia::render('bilan/index', [
            'groups' => array_map(fn (FoodGroup $group) => [
                'value' => $group->value,
                'label' => $group->label(),
            ], FoodGroup::cases()),
            'kinds' => array_map(fn (PreferenceKind $kind) => [
                'value' => $kind->value,
                'label' => $kind->label(),
            ], PreferenceKind::cases()),
            'cells' => (object) $saved->all(),
        ]);
    }

    public function update(SaveFoodPreferencesRequest $request): RedirectResponse
    {
        $user = $request->user();

        DB::transaction(function () use ($request, $user): void {
            foreach ($request->validated('cells') as $group => $row) {
                foreach ($row as $kind => $content) {
                    $content = trim((string) $content);
                    $match = ['food_group' => $group, 'kind' => $kind];

                    if ($content === '') {
                        $user->foodPreferences()->where($match)->delete();
                    } else {
                        $user->foodPreferences()->updateOrCreate($match, ['content' => $content]);
                    }
                }
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Bilan enregistré.')]);

        return back();
    }
}
