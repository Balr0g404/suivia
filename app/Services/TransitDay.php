<?php

namespace App\Services;

use App\Models\Scopes\OwnedByUserScope;
use App\Models\TransitEvent;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;

class TransitDay
{
    /**
     * @return array{events: list<array<string, mixed>>, summary: array{voids: int, nocturias: int, stools: int}}
     */
    public function forDate(User $user, CarbonInterface $date): array
    {
        $timezone = (string) config('app.timezone');
        $start = Carbon::createFromFormat('!Y-m-d', $date->format('Y-m-d'), $timezone) ?? Carbon::now($timezone)->startOfDay();
        $end = $start->copy()->addDay()->startOfDay();

        $events = TransitEvent::query()
            ->withoutGlobalScope(OwnedByUserScope::class)
            ->where('user_id', $user->id)
            ->where('occurred_at', '>=', $start->copy()->utc())
            ->where('occurred_at', '<', $end->copy()->utc())
            ->orderBy('occurred_at')
            ->orderBy('id')
            ->get();

        return [
            'events' => array_values($events->map(fn (TransitEvent $event) => $this->serialise($event))->all()),
            'summary' => [
                'voids' => $events->where('type', TransitEvent::TYPE_VOID)->count(),
                'nocturias' => $events->where('type', TransitEvent::TYPE_VOID)->where('asleep', true)->count(),
                'stools' => $events->where('type', TransitEvent::TYPE_STOOL)->count(),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serialise(TransitEvent $event): array
    {
        return [
            'id' => $event->id,
            'type' => $event->type,
            'occurred_at' => $event->occurred_at->format('Y-m-d\TH:i'),
            'time' => $event->occurred_at->format('H:i'),
            'comment' => $event->comment,
            'urgency_level' => $event->urgency_level,
            'leak' => $event->leak,
            'asleep' => $event->asleep,
            'bristol' => $event->bristol,
            'stool_urgent' => $event->stool_urgent,
            'straining_or_pain' => $event->straining_or_pain,
            'blood' => $event->blood,
        ];
    }
}
