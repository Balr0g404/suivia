<?php

namespace App\Http\Requests;

use App\Enums\Meal;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveFoodEntryRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $macro = ['nullable', 'numeric', 'between:0,100', 'decimal:0,2'];

        return [
            'date' => ['required', 'date_format:Y-m-d'],
            'eaten_at' => ['nullable', 'date_format:H:i'],
            'meal' => ['required', Rule::enum(Meal::class)],
            'name' => ['required', 'string', 'max:120'],
            'quantity_g' => ['required', 'numeric', 'gt:0', 'max:99999', 'decimal:0,2'],
            'kcal_per_100g' => ['required', 'numeric', 'between:0,900', 'decimal:0,2'],
            'protein_per_100g' => $macro,
            'carbs_per_100g' => $macro,
            'fat_per_100g' => $macro,
            'food_id' => [
                'nullable',
                'integer',
                Rule::exists('foods', 'id')->where('user_id', $this->user()->id),
            ],
            'save_to_catalog' => ['sometimes', 'boolean'],
        ];
    }
}
