<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class WeightPeriodRequest extends FormRequest
{
    public const KEYS = ['30', '90', '12m', 'all'];

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return ['period' => ['nullable', Rule::in(self::KEYS)]];
    }

    public function periodKey(): string
    {
        return (string) ($this->validated('period') ?? '30');
    }
}
