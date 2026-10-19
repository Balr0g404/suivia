<?php

namespace App\Http\Controllers;

use App\Enums\FoodGroup;
use App\Enums\PreferenceKind;
use App\Http\Requests\SaveFoodPreferencesRequest;
use Dompdf\Dompdf;
use Dompdf\Options;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Carbon;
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

    /**
     * The person's answers as a report to hand to a health professional: only the filled groups, one block each.
     */
    public function export(Request $request): HttpResponse
    {
        $user = $request->user();
        $saved = $user->foodPreferences()->get()->groupBy('food_group');

        $groups = [];
        $blank = [];

        foreach (FoodGroup::cases() as $group) {
            $rows = [];

            foreach (PreferenceKind::cases() as $kind) {
                $content = trim((string) $saved->get($group->value)?->firstWhere('kind', $kind->value)?->content);

                if ($content !== '') {
                    $rows[] = ['label' => $kind->label(), 'content' => $content];
                }
            }

            if ($rows === []) {
                $blank[] = mb_strtolower($group->label());
            } else {
                $groups[] = ['label' => $group->label(), 'rows' => $rows];
            }
        }

        $today = Carbon::now();
        $today->setLocale('fr');

        $dompdf = new Dompdf((new Options)->set('isRemoteEnabled', false)->set('defaultFont', 'DejaVu Sans'));
        $dompdf->loadHtml(view('bilan.report', [
            'name' => $user->name,
            'date' => $today->isoFormat('D MMMM YYYY'),
            'groups' => $groups,
            'blank' => $groups === [] ? [] : $blank,
        ])->render());
        $dompdf->setPaper('A4');
        $dompdf->render();

        return response($dompdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="bilan-alimentaire-'.now()->format('Y-m-d').'.pdf"',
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
