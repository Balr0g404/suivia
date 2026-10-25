<?php

namespace App\Http\Requests;

use App\Models\Treatment;
use App\Support\CalendarDay;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveTreatmentRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $limit = CalendarDay::today()->addYears(5)->toDateString();
        $asNeeded = $this->input('schedule') === 'as_needed';

        return [
            'name' => ['required', 'string', 'max:120'],
            'dose' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'schedule' => ['required', Rule::in(Treatment::SCHEDULES)],
            'weekdays' => ['exclude_unless:schedule,weekdays', 'required', 'array', 'min:1', 'max:7'],
            'weekdays.*' => ['integer', 'between:1,7', 'distinct'],
            'interval_days' => ['exclude_unless:schedule,interval', 'required', 'integer', 'between:2,365'],
            'starts_on' => ['required', 'date_format:Y-m-d', 'after_or_equal:2000-01-01', 'before_or_equal:'.$limit],
            'ends_on' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:starts_on', 'before_or_equal:'.$limit],
            'remind' => ['required', 'boolean'],
            'reminder_delay_minutes' => ['nullable', 'integer', 'between:0,720'],
            'times' => $asNeeded ? ['array', 'max:0'] : ['required', 'array', 'min:1', 'max:12'],
            'times.*.time' => ['required', 'date_format:H:i', 'distinct'],
            'times.*.dose' => ['nullable', 'string', 'max:120'],
            'times.*.slot_id' => ['nullable', 'integer', Rule::exists('treatment_slots', 'id')->where('user_id', $this->user()?->id)],
            'min_interval_minutes' => ['exclude_unless:schedule,as_needed', 'nullable', 'integer', 'between:5,10080'],
        ];
    }
}
