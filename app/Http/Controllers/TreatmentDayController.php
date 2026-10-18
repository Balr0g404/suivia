<?php

namespace App\Http\Controllers;

use App\Services\DoseGenerator;
use App\Services\TreatmentDay;
use App\Support\CalendarDay;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TreatmentDayController extends Controller
{
    public function show(Request $request, TreatmentDay $treatments, DoseGenerator $generator, ?string $date = null): Response
    {
        $today = CalendarDay::today();
        $day = $date === null ? $today : CalendarDay::parse($date);
        $user = $request->user();

        $generator->ensureFor($user, $day);

        return Inertia::render('treatments/index', [
            'date' => $day->toDateString(),
            'prevDate' => $day->subDay()->toDateString(),
            'nextDate' => $day->addDay()->toDateString(),
            'today' => $today->toDateString(),
            'now' => now()->format('Y-m-d\TH:i'),
            ...$treatments->forDate($user, $day),
        ]);
    }
}
