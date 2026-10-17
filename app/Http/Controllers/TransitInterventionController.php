<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveTransitInterventionRequest;
use App\Models\TransitIntervention;
use App\Support\CalendarDay;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TransitInterventionController extends Controller
{
    public function index(Request $request): Response
    {
        $today = CalendarDay::today()->toDateString();

        $rows = $request->user()->transitInterventions()->orderByDesc('starts_on')->orderByDesc('id')->get();

        $items = $rows->map(fn (TransitIntervention $row) => [
            'id' => $row->id,
            'name' => $row->name,
            'kind' => $row->kind,
            'starts_on' => $row->starts_on->toDateString(),
            'ends_on' => $row->ends_on?->toDateString(),
            'notes' => $row->notes,
            'status' => self::status($row, $today),
        ]);

        $rank = ['active' => 0, 'planned' => 1, 'ended' => 2];

        return Inertia::render('transit/interventions', [
            'today' => $today,
            'interventions' => array_values($items->sortBy(fn (array $item) => $rank[$item['status']])->values()->all()),
        ]);
    }

    public function store(SaveTransitInterventionRequest $request): RedirectResponse
    {
        Gate::authorize('create', TransitIntervention::class);

        TransitIntervention::create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Intervention enregistrée.')]);

        return to_route('transit.interventions.index');
    }

    public function update(SaveTransitInterventionRequest $request, TransitIntervention $intervention): RedirectResponse
    {
        Gate::authorize('update', $intervention);

        $intervention->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Intervention modifiée.')]);

        return to_route('transit.interventions.index');
    }

    public function destroy(TransitIntervention $intervention): RedirectResponse
    {
        Gate::authorize('delete', $intervention);

        $intervention->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Intervention supprimée.')]);

        return to_route('transit.interventions.index');
    }

    public function end(TransitIntervention $intervention): RedirectResponse
    {
        Gate::authorize('update', $intervention);

        $today = CalendarDay::today()->toDateString();

        if (self::status($intervention, $today) !== 'active' || $intervention->starts_on->toDateString() > $today) {
            throw ValidationException::withMessages([
                'ends_on' => __('Seule une intervention en cours peut être terminée aujourd’hui.'),
            ]);
        }

        $intervention->update(['ends_on' => $today]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Intervention terminée.')]);

        return to_route('transit.interventions.index');
    }

    private static function status(TransitIntervention $row, string $today): string
    {
        return match (true) {
            $row->starts_on->toDateString() > $today => 'planned',
            $row->ends_on === null || $row->ends_on->toDateString() >= $today => 'active',
            default => 'ended',
        };
    }
}
