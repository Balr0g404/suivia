<?php

use App\Http\Controllers\FoodController;
use App\Http\Controllers\FoodEntryController;
use App\Http\Controllers\JournalController;
use App\Http\Controllers\TransitEventController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    Route::get('journal/{date?}', [JournalController::class, 'show'])
        ->where('date', '\d{4}-\d{2}-\d{2}')
        ->name('journal.show');

    Route::post('entries', [FoodEntryController::class, 'store'])
        ->middleware('throttle:60,1')->name('entries.store');
    Route::put('entries/{entry}', [FoodEntryController::class, 'update'])
        ->middleware('throttle:60,1')->name('entries.update');
    Route::delete('entries/{entry}', [FoodEntryController::class, 'destroy'])
        ->middleware('throttle:60,1')->name('entries.destroy');
    Route::post('entries/{entry}/duplicate', [FoodEntryController::class, 'duplicate'])
        ->middleware('throttle:60,1')->name('entries.duplicate');

    // Provisoire : remplacé par TransitController en Task 5.
    Route::get('transit/{date?}', fn () => 'transit')
        ->where('date', '\d{4}-\d{2}-\d{2}')
        ->name('transit.show');

    Route::post('transit/events', [TransitEventController::class, 'store'])
        ->middleware('throttle:60,1')->name('transit.events.store');
    Route::put('transit/events/{event}', [TransitEventController::class, 'update'])
        ->middleware('throttle:60,1')->name('transit.events.update');
    Route::delete('transit/events/{event}', [TransitEventController::class, 'destroy'])
        ->middleware('throttle:60,1')->name('transit.events.destroy');
    Route::patch('transit/events/{event}/asleep', [TransitEventController::class, 'toggleAsleep'])
        ->middleware('throttle:120,1')->name('transit.events.asleep');

    Route::get('foods', [FoodController::class, 'index'])->name('foods.index');
    Route::get('foods/search', [FoodController::class, 'search'])
        ->middleware('throttle:120,1')->name('foods.search');
    Route::post('foods', [FoodController::class, 'store'])
        ->middleware('throttle:60,1')->name('foods.store');
    Route::put('foods/{food}', [FoodController::class, 'update'])
        ->middleware('throttle:60,1')->name('foods.update');
    Route::delete('foods/{food}', [FoodController::class, 'destroy'])
        ->middleware('throttle:60,1')->name('foods.destroy');
});

require __DIR__.'/settings.php';
