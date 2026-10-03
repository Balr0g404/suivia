<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class SaveFoodRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $macro = ['nullable', 'numeric', 'between:0,100', 'decimal:0,2'];

        return [
            'name' => ['required', 'string', 'max:120'],
            'kcal_per_100g' => ['required', 'numeric', 'between:0,900', 'decimal:0,2'],
            'protein_per_100g' => $macro,
            'carbs_per_100g' => $macro,
            'fat_per_100g' => $macro,
        ];
    }
}
