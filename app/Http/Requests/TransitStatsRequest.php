<?php

namespace App\Http\Requests;

use App\Models\TransitIntervention;
use App\Services\Stats\StatsPeriod;
use App\Support\CalendarDay;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TransitStatsRequest extends FormRequest
{
    public const PERIODS = ['7', '30', '90', 'custom'];

    public const BEFORE = [7, 14, 30, 60];

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $today = CalendarDay::today();

        return [
            'period' => ['nullable', Rule::in(self::PERIODS)],
            'from' => [
                'required_if:period,custom', 'nullable', 'date_format:Y-m-d',
                'after_or_equal:'.$today->subDays(StatsRequest::MAX_DAYS - 1)->toDateString(),
            ],
            'to' => [
                'required_if:period,custom', 'nullable', 'date_format:Y-m-d',
                'before_or_equal:'.$today->toDateString(), 'after_or_equal:from',
            ],
            'before' => ['nullable', Rule::in(array_map('strval', self::BEFORE))],
            'intervention' => [
                'nullable', 'integer',
                Rule::exists(TransitIntervention::class, 'id')->where('user_id', $this->user()?->id),
            ],
        ];
    }

    public function period(): StatsPeriod
    {
        return StatsPeriod::resolve((string) ($this->validated('period') ?? '30'), $this->validated('from'), $this->validated('to'));
    }

    public function beforeDays(): int
    {
        return (int) ($this->validated('before') ?? 14);
    }

    public function selectedIntervention(): ?int
    {
        $id = $this->validated('intervention');

        return $id === null ? null : (int) $id;
    }
}
