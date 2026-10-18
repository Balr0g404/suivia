<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('treatments:generate')->dailyAt('00:05')->onOneServer();
Schedule::command('treatments:remind')->everyMinute()->withoutOverlapping(5)->onOneServer();
