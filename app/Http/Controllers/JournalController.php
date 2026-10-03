<?php

namespace App\Http\Controllers;

use App\Services\DayJournal;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class JournalController extends Controller
{
    public function show(Request $request, DayJournal $journal, ?string $date = null): Response
    {
        $today = CarbonImmutable::now()->startOfDay();
        $day = $date === null ? $today : $this->parse($date);

        return Inertia::render('journal', [
            'date' => $day->toDateString(),
            'prevDate' => $day->subDay()->toDateString(),
            'nextDate' => $day->addDay()->toDateString(),
            'today' => $today->toDateString(),
            ...$journal->forDate($request->user(), $day),
        ]);
    }

    private function parse(string $date): CarbonImmutable
    {
        $parsed = CarbonImmutable::createFromFormat('!Y-m-d', $date);

        abort_if(! $parsed instanceof CarbonImmutable || $parsed->format('Y-m-d') !== $date, 404);

        return $parsed;
    }
}
