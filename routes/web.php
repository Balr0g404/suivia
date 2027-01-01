<?php

use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\AssessmentController;
use App\Http\Controllers\BudgetController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FoodController;
use App\Http\Controllers\FoodEntryController;
use App\Http\Controllers\JournalController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PasswordChangeController;
use App\Http\Controllers\PushSubscriptionController;
use App\Http\Controllers\StatsController;
use App\Http\Controllers\TransitController;
use App\Http\Controllers\TransitEventController;
use App\Http\Controllers\TransitExcludedDayController;
use App\Http\Controllers\TransitInterventionController;
use App\Http\Controllers\TransitSettingsController;
use App\Http\Controllers\TransitStatsController;
use App\Http\Controllers\TreatmentController;
use App\Http\Controllers\TreatmentDayController;
use App\Http\Controllers\TreatmentDoseController;
use App\Http\Controllers\TreatmentSlotController;
use App\Http\Controllers\WeightController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::post('notifications/abonnement', [PushSubscriptionController::class, 'store'])
        ->middleware('throttle:30,1')->name('push.subscribe');
    Route::delete('notifications/abonnement', [PushSubscriptionController::class, 'destroy'])
        ->middleware('throttle:30,1')->name('push.unsubscribe');
    Route::post('notifications/essai', [PushSubscriptionController::class, 'test'])
        ->middleware('throttle:6,1')->name('push.test');
    Route::post('notifications/lues', [NotificationController::class, 'markAllRead'])
        ->middleware('throttle:60,1')->name('notifications.read-all');
    Route::post('notifications/{notification}/lue', [NotificationController::class, 'markRead'])
        ->middleware('throttle:120,1')->name('notifications.read');

    Route::middleware('module:journal')->group(function () {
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
        Route::get('budget', [BudgetController::class, 'index'])->name('budget.index');
        Route::post('budget', [BudgetController::class, 'store'])
            ->middleware('throttle:60,1')->name('budget.store');
        Route::put('budget/goals', [BudgetController::class, 'updateGoals'])
            ->middleware('throttle:60,1')->name('budget.goals.update');
        Route::delete('budget/{budget}', [BudgetController::class, 'destroy'])
            ->middleware('throttle:60,1')->name('budget.destroy');
        Route::get('stats', [StatsController::class, 'index'])
            ->middleware('throttle:120,1')->name('stats.index');
        Route::get('foods', [FoodController::class, 'index'])->name('foods.index');
        Route::get('foods/search', [FoodController::class, 'search'])
            ->middleware('throttle:120,1')->name('foods.search');
        Route::get('foods/barcode/{barcode}', [FoodController::class, 'barcode'])
            ->where('barcode', '\d{8,14}')
            ->middleware('throttle:120,1')->name('foods.barcode');
        Route::post('foods', [FoodController::class, 'store'])
            ->middleware('throttle:60,1')->name('foods.store');
        Route::put('foods/{food}', [FoodController::class, 'update'])
            ->middleware('throttle:60,1')->name('foods.update');
        Route::delete('foods/{food}', [FoodController::class, 'destroy'])
            ->middleware('throttle:60,1')->name('foods.destroy');
    });

    Route::middleware('module:transit')->group(function () {
        Route::get('transit/{date?}', [TransitController::class, 'show'])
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
        Route::put('transit/excluded-days/{date}', [TransitExcludedDayController::class, 'store'])
            ->where('date', '\d{4}-\d{2}-\d{2}')
            ->middleware('throttle:60,1')->name('transit.excluded-days.store');
        Route::delete('transit/excluded-days/{date}', [TransitExcludedDayController::class, 'destroy'])
            ->where('date', '\d{4}-\d{2}-\d{2}')
            ->middleware('throttle:60,1')->name('transit.excluded-days.destroy');
        Route::get('transit/interventions', [TransitInterventionController::class, 'index'])
            ->name('transit.interventions.index');
        Route::post('transit/interventions', [TransitInterventionController::class, 'store'])
            ->middleware('throttle:60,1')->name('transit.interventions.store');
        Route::put('transit/interventions/{intervention}', [TransitInterventionController::class, 'update'])
            ->middleware('throttle:60,1')->name('transit.interventions.update');
        Route::delete('transit/interventions/{intervention}', [TransitInterventionController::class, 'destroy'])
            ->middleware('throttle:60,1')->name('transit.interventions.destroy');
        Route::post('transit/interventions/{intervention}/end', [TransitInterventionController::class, 'end'])
            ->middleware('throttle:60,1')->name('transit.interventions.end');
        Route::put('transit/settings/night', [TransitSettingsController::class, 'updateNight'])
            ->middleware('throttle:60,1')->name('transit.settings.night');
        Route::get('transit/stats', TransitStatsController::class)
            ->middleware('throttle:120,1')->name('transit.stats');
    });

    Route::middleware('module:treatments')->group(function () {
        Route::get('traitements/gestion', [TreatmentController::class, 'manage'])->name('treatments.manage');
        Route::get('traitements/{date?}', [TreatmentDayController::class, 'show'])
            ->where('date', '\d{4}-\d{2}-\d{2}')->name('treatments.show');
        Route::post('traitements/prises/{dose}/prise', [TreatmentDoseController::class, 'take'])
            ->whereNumber('dose')->middleware('throttle:120,1')->name('treatments.doses.take');
        Route::post('traitements/prises/{dose}/saut', [TreatmentDoseController::class, 'skip'])
            ->whereNumber('dose')->middleware('throttle:120,1')->name('treatments.doses.skip');
        Route::post('traitements/prises/{dose}/attente', [TreatmentDoseController::class, 'reset'])
            ->whereNumber('dose')->middleware('throttle:120,1')->name('treatments.doses.reset');
        Route::post('traitements/prise-ponctuelle', [TreatmentDoseController::class, 'oneOff'])
            ->middleware('throttle:60,1')->name('treatments.doses.one-off');
        Route::post('traitements/{treatment}/prises', [TreatmentDoseController::class, 'store'])
            ->whereNumber('treatment')->middleware('throttle:60,1')->name('treatments.doses.store');
        Route::post('traitements/creneaux', [TreatmentSlotController::class, 'store'])
            ->middleware('throttle:60,1')->name('treatments.slots.store');
        Route::put('traitements/creneaux/{slot}', [TreatmentSlotController::class, 'update'])
            ->whereNumber('slot')->middleware('throttle:60,1')->name('treatments.slots.update');
        Route::delete('traitements/creneaux/{slot}', [TreatmentSlotController::class, 'destroy'])
            ->whereNumber('slot')->middleware('throttle:60,1')->name('treatments.slots.destroy');
        Route::post('traitements', [TreatmentController::class, 'store'])
            ->middleware('throttle:60,1')->name('treatments.store');
        Route::put('traitements/{treatment}', [TreatmentController::class, 'update'])
            ->whereNumber('treatment')->middleware('throttle:60,1')->name('treatments.update');
        Route::delete('traitements/{treatment}', [TreatmentController::class, 'destroy'])
            ->whereNumber('treatment')->middleware('throttle:60,1')->name('treatments.destroy');
        Route::post('traitements/{treatment}/pause', [TreatmentController::class, 'pause'])
            ->whereNumber('treatment')->middleware('throttle:60,1')->name('treatments.pause');
        Route::post('traitements/{treatment}/fin', [TreatmentController::class, 'end'])
            ->whereNumber('treatment')->middleware('throttle:60,1')->name('treatments.end');
    });

    Route::middleware('module:bilan')->group(function () {
        Route::get('bilan', [AssessmentController::class, 'show'])->name('bilan.show');
        Route::get('bilan/export', [AssessmentController::class, 'export'])
            ->middleware('throttle:20,1')->name('bilan.export');
        Route::put('bilan', [AssessmentController::class, 'update'])
            ->middleware('throttle:60,1')->name('bilan.update');
    });

    Route::middleware('module:weight')->group(function () {
        Route::get('weight', [WeightController::class, 'index'])
            ->middleware('throttle:120,1')->name('weight.index');
        Route::post('weight', [WeightController::class, 'store'])
            ->middleware('throttle:60,1')->name('weight.store');
        Route::post('weight/goal', [WeightController::class, 'storeGoal'])
            ->middleware('throttle:60,1')->name('weight.goal.store');
        Route::delete('weight/goal', [WeightController::class, 'destroyGoal'])
            ->middleware('throttle:60,1')->name('weight.goal.destroy');
        Route::delete('weight/{entry}', [WeightController::class, 'destroy'])
            ->whereNumber('entry')->middleware('throttle:60,1')->name('weight.destroy');
    });
});

Route::middleware(['auth', 'verified', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('users', [AdminUserController::class, 'index'])->name('users.index');
    Route::post('users', [AdminUserController::class, 'store'])
        ->middleware('throttle:30,1')->name('users.store');
    Route::patch('users/{user}/role', [AdminUserController::class, 'updateRole'])->name('users.role');
    Route::post('users/{user}/password', [AdminUserController::class, 'resetPassword'])
        ->middleware('throttle:30,1')->name('users.password');
    Route::post('users/{user}/disable', [AdminUserController::class, 'disable'])->name('users.disable');
    Route::post('users/{user}/enable', [AdminUserController::class, 'enable'])->name('users.enable');
    Route::delete('users/{user}', [AdminUserController::class, 'destroy'])->name('users.destroy');
});

Route::middleware('auth')->group(function () {
    Route::get('password/change', [PasswordChangeController::class, 'show'])->name('password.change.show');
    Route::put('password/change', [PasswordChangeController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('password.change.update');
});

require __DIR__.'/settings.php';
