<?php

namespace App\Http\Requests;

use App\Support\CalendarDay;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class SaveWeightRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'date' => [
                'required', 'date_format:Y-m-d',
                'after_or_equal:2000-01-01',
                'before_or_equal:'.CalendarDay::today()->toDateString(),
            ],
            'weight_kg' => ['required', 'numeric', 'between:20,400', 'decimal:0,1'],
        ];
    }
}
