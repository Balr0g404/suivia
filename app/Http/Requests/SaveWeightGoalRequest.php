<?php

namespace App\Http\Requests;

use App\Support\CalendarDay;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class SaveWeightGoalRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|Closure|string>
     */
    public function rules(): array
    {
        $today = CalendarDay::today();

        return [
            'target_weight_kg' => [
                'required', 'numeric', 'between:20,400', 'decimal:0,1',
                function (string $attribute, mixed $value, Closure $fail): void {
                    $latest = $this->user()->weightEntries()->orderByDesc('date')->value('weight_kg');

                    if ($latest === null) {
                        $fail(__('Ajoutez d’abord une pesée : elle sert de point de départ à l’objectif.'));
                    } elseif (round(abs((float) $value - (float) $latest), 1) < 0.1) {
                        $fail(__('Le poids cible doit différer de votre dernier poids.'));
                    }
                },
            ],
            'target_date' => [
                'nullable', 'date_format:Y-m-d',
                'after:'.$today->toDateString(),
                'before_or_equal:'.$today->addYears(5)->toDateString(),
            ],
        ];
    }

    public function targetWeight(): float
    {
        return (float) $this->validated('target_weight_kg');
    }
}
