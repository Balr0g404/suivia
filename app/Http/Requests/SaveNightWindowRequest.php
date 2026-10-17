<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class SaveNightWindowRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'night_starts_at' => ['required', 'date_format:H:i'],
            'night_ends_at' => ['required', 'date_format:H:i', 'different:night_starts_at'],
        ];
    }
}
