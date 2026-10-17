<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveBudgetRequest;
use App\Models\CalorieBudget;
use App\Services\BudgetResolver;
use App\Support\CalendarDay;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BudgetController extends Controller
{
    public function index(Request $request, BudgetResolver $budgets): Response
    {
        $user = $request->user();
        $today = CalendarDay::today()->toDateString();

        $rows = $user->calorieBudgets()->orderByDesc('effective_from')->get();
        $currentId = $rows->first(fn (CalorieBudget $budget) => $budget->effective_from->toDateString() <= $today)?->id;

        return Inertia::render('budget/index', [
            'today' => $today,
            'current_kcal' => $budgets->forDate($user, $today),
            'budgets' => array_values($rows->map(fn (CalorieBudget $budget) => [
                'id' => $budget->id,
                'daily_kcal' => $budget->daily_kcal,
                'effective_from' => $budget->effective_from->toDateString(),
                'is_current' => $budget->id === $currentId,
                'is_planned' => $budget->effective_from->toDateString() > $today,
            ])->all()),
        ]);
    }

    public function store(SaveBudgetRequest $request): RedirectResponse
    {
        Gate::authorize('create', CalorieBudget::class);

        $request->user()->calorieBudgets()->updateOrCreate(
            ['effective_from' => $request->validated('effective_from')],
            ['daily_kcal' => $request->validated('daily_kcal')],
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Budget enregistré.')]);

        return to_route('budget.index');
    }

    public function destroy(CalorieBudget $budget): RedirectResponse
    {
        Gate::authorize('delete', $budget);

        $budget->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Budget supprimé.')]);

        return to_route('budget.index');
    }
}
