<?php

namespace App\Services;

use App\Models\CalorieBudget;
use App\Models\Scopes\OwnedByUserScope;
use App\Models\User;
use Carbon\CarbonInterface;

class BudgetResolver
{
    public function forDate(User $user, CarbonInterface|string $date): ?int
    {
        $day = $date instanceof CarbonInterface ? $date->toDateString() : $date;

        $kcal = CalorieBudget::query()
            ->withoutGlobalScope(OwnedByUserScope::class)
            ->where('user_id', $user->id)
            ->whereDate('effective_from', '<=', $day)
            ->orderByDesc('effective_from')
            ->value('daily_kcal');

        return $kcal === null ? null : (int) $kcal;
    }
}
