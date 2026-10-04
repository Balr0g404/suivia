<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveTransitEventRequest;
use App\Models\TransitEvent;
use App\Services\TransitNightDefault;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class TransitEventController extends Controller
{
    private const INTEGERS = ['urgency_level', 'bristol'];

    private const BOOLEANS = ['leak', 'asleep', 'stool_urgent', 'straining_or_pain', 'blood'];

    public function store(SaveTransitEventRequest $request, TransitNightDefault $nightDefault): RedirectResponse
    {
        Gate::authorize('create', TransitEvent::class);

        $data = $this->normalise($request->validated());

        if ($data['type'] === TransitEvent::TYPE_VOID) {
            $data['urgency_level'] ??= 0;
            $data['leak'] ??= false;
            $data['asleep'] ??= $nightDefault->isAsleepByDefault($request->user(), $data['occurred_at']);
        } else {
            $data['stool_urgent'] ??= false;
            $data['straining_or_pain'] ??= false;
            $data['blood'] ??= false;
        }

        $event = TransitEvent::create($data);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Événement enregistré.')]);

        return to_route('transit.show', $event->occurred_at->toDateString());
    }

    public function update(SaveTransitEventRequest $request, TransitEvent $event): RedirectResponse
    {
        Gate::authorize('update', $event);

        $data = $this->normalise($request->validated());
        unset($data['type']);

        // The type-specific columns are NOT NULL for their type: a null means "not sent".
        foreach ([...self::INTEGERS, ...self::BOOLEANS] as $key) {
            if (array_key_exists($key, $data) && $data[$key] === null) {
                unset($data[$key]);
            }
        }

        $event->update($data);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Événement modifié.')]);

        return to_route('transit.show', $event->occurred_at->toDateString());
    }

    public function destroy(TransitEvent $event): RedirectResponse
    {
        Gate::authorize('delete', $event);

        $date = $event->occurred_at->toDateString();
        $event->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Événement supprimé.')]);

        return to_route('transit.show', $date);
    }

    public function toggleAsleep(TransitEvent $event): RedirectResponse
    {
        Gate::authorize('update', $event);

        abort_unless($event->type === TransitEvent::TYPE_VOID, 422);

        $event->update(['asleep' => ! $event->asleep]);

        return back();
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function normalise(array $data): array
    {
        if (isset($data['occurred_at'])) {
            $data['occurred_at'] = Carbon::createFromFormat('Y-m-d\TH:i', (string) $data['occurred_at'], (string) config('app.timezone'));
        }

        foreach (self::INTEGERS as $key) {
            if (isset($data[$key])) {
                $data[$key] = (int) $data[$key];
            }
        }

        foreach (self::BOOLEANS as $key) {
            if (isset($data[$key])) {
                $data[$key] = (bool) $data[$key];
            }
        }

        return $data;
    }
}
