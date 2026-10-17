<?php

namespace App\Http\Requests;

use App\Services\Stats\StatsPeriod;
use App\Support\CalendarDay;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StatsRequest extends FormRequest
{
    public const MAX_DAYS = 1830;

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $today = CalendarDay::today();

        return [
            'period' => ['nullable', Rule::in(StatsPeriod::KEYS)],
            'from' => [
                'required_if:period,custom', 'nullable', 'date_format:Y-m-d',
                'after_or_equal:'.$today->subDays(self::MAX_DAYS - 1)->toDateString(),
            ],
            'to' => [
                'required_if:period,custom', 'nullable', 'date_format:Y-m-d',
                'before_or_equal:'.$today->toDateString(),
                'after_or_equal:from',
            ],
        ];
    }

    public function period(): StatsPeriod
    {
        $key = (string) ($this->validated('period') ?? '30');

        return StatsPeriod::resolve($key, $this->validated('from'), $this->validated('to'));
    }
}
