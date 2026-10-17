<?php

namespace App\Http\Controllers;

use App\Services\DayJournal;
use App\Services\TransitDay;
use App\Support\CalendarDay;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, DayJournal $journal, TransitDay $transit): Response
    {
        $today = CalendarDay::today();
        $user = $request->user();
        $day = $journal->forDate($user, $today);

        return Inertia::render('dashboard', [
            'today' => $today->toDateString(),
            'budget' => $day['budget'],
            'totals' => $day['totals'],
            'transit' => $transit->forDate($user, $today)['summary'],
        ]);
    }
}
