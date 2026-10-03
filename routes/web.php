<?php

use App\Http\Controllers\FoodEntryController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    // Provisoire : remplacé par JournalController en Task 5.
    Route::get('journal/{date?}', fn () => 'journal')->name('journal.show');

    Route::post('entries', [FoodEntryController::class, 'store'])
        ->middleware('throttle:60,1')->name('entries.store');
    Route::put('entries/{entry}', [FoodEntryController::class, 'update'])
        ->middleware('throttle:60,1')->name('entries.update');
    Route::delete('entries/{entry}', [FoodEntryController::class, 'destroy'])
        ->middleware('throttle:60,1')->name('entries.destroy');
    Route::post('entries/{entry}/duplicate', [FoodEntryController::class, 'duplicate'])
        ->middleware('throttle:60,1')->name('entries.duplicate');
});

require __DIR__.'/settings.php';
