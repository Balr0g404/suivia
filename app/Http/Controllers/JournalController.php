<?php

namespace App\Http\Controllers;

use App\Services\DayJournal;
use App\Support\CalendarDay;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class JournalController extends Controller
{
    public function show(Request $request, DayJournal $journal, ?string $date = null): Response
    {
        $today = CalendarDay::today();
        $day = $date === null ? $today : CalendarDay::parse($date);

        return Inertia::render('journal', [
            'date' => $day->toDateString(),
            'prevDate' => $day->subDay()->toDateString(),
            'nextDate' => $day->addDay()->toDateString(),
            'today' => $today->toDateString(),
            ...$journal->forDate($request->user(), $day),
        ]);
    }
}
