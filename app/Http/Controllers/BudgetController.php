<?php

namespace App\Http\Controllers;

use App\Enums\Nutrient;
use App\Http\Requests\SaveBudgetRequest;
use App\Http\Requests\SaveNutrientGoalsRequest;
use App\Models\CalorieBudget;
use App\Models\NutrientGoal;
use App\Models\User;
use App\Services\BudgetResolver;
use App\Support\CalendarDay;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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
            'nutrient_goals' => $this->goalRows($user),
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

    public function updateGoals(SaveNutrientGoalsRequest $request): RedirectResponse
    {
        Gate::authorize('create', NutrientGoal::class);

        $user = $request->user();
        $goals = (array) $request->validated('goals');

        DB::transaction(function () use ($user, $goals) {
            foreach (Nutrient::cases() as $nutrient) {
                $goal = $goals[$nutrient->value] ?? null;

                if (is_array($goal) && ($goal['amount_g'] ?? null) !== null) {
                    $user->nutrientGoals()->updateOrCreate(
                        ['nutrient' => $nutrient->value],
                        ['type' => $goal['type'], 'amount_g' => $goal['amount_g']],
                    );
                } else {
                    $user->nutrientGoals()->where('nutrient', $nutrient->value)->delete();
                }
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Objectifs enregistrés.')]);

        return to_route('budget.index');
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function goalRows(User $user): array
    {
        $goals = $user->nutrientGoals()->get()->keyBy('nutrient');

        return array_map(function (Nutrient $nutrient) use ($goals) {
            $goal = $goals->get($nutrient->value);

            return [
                'nutrient' => $nutrient->value,
                'label' => $nutrient->label(),
                'default_type' => $nutrient->defaultGoalType(),
                'goal' => $goal === null ? null : ['type' => $goal->type, 'amount_g' => (float) $goal->amount_g],
            ];
        }, Nutrient::cases());
    }
}
