<?php

namespace App\Http\Requests;

use App\Support\CalendarDay;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class SaveBudgetRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'daily_kcal' => ['required', 'integer', 'between:500,6000'],
            'effective_from' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:2000-01-01',
                'before_or_equal:'.CalendarDay::today()->addYear()->toDateString(),
            ],
        ];
    }
}
