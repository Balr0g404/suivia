<?php

namespace App\Http\Controllers;

use App\Services\TransitDay;
use App\Support\CalendarDay;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TransitController extends Controller
{
    public function show(Request $request, TransitDay $transit, ?string $date = null): Response
    {
        $today = CalendarDay::today();
        $day = $date === null ? $today : CalendarDay::parse($date);
        $user = $request->user();

        return Inertia::render('transit/index', [
            'date' => $day->toDateString(),
            'prevDate' => $day->subDay()->toDateString(),
            'nextDate' => $day->addDay()->toDateString(),
            'today' => $today->toDateString(),
            'now' => now()->format('Y-m-d\TH:i'),
            'night' => [
                'starts_at' => substr((string) $user->night_starts_at, 0, 5),
                'ends_at' => substr((string) $user->night_ends_at, 0, 5),
            ],
            'excluded' => $user->transitExcludedDays()->where('date', $day->toDateString())->exists(),
            ...$transit->forDate($user, $day),
        ]);
    }
}
