<?php

namespace App\Http\Requests;

use App\Models\TransitIntervention;
use App\Support\CalendarDay;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveTransitInterventionRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $limit = CalendarDay::today()->addYear()->toDateString();

        return [
            'name' => ['required', 'string', 'max:120'],
            'kind' => ['required', Rule::in(TransitIntervention::KINDS)],
            'starts_on' => ['required', 'date_format:Y-m-d', 'after_or_equal:2000-01-01', 'before_or_equal:'.$limit],
            'ends_on' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:starts_on', 'before_or_equal:'.$limit],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
