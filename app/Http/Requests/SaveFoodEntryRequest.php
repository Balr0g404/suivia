<?php

namespace App\Http\Requests;

use App\Enums\Emotion;
use App\Enums\Meal;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveFoodEntryRequest extends FormRequest
{
    /**
     * An entry is always created from one of the user's foods; when editing, the food is optional
     * (historical entries may have none) and only changes when sent.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'date' => ['required', 'date_format:Y-m-d'],
            'eaten_at' => ['nullable', 'date_format:H:i'],
            'meal' => ['required', Rule::enum(Meal::class)],
            'emotion' => ['nullable', Rule::enum(Emotion::class)],
            'emotion_comment' => ['nullable', 'string', 'max:300'],
            'quantity_g' => ['required', 'numeric', 'gt:0', 'max:99999', 'decimal:0,2'],
            'food_id' => [
                $this->isMethod('POST') ? 'required' : 'nullable',
                'integer',
                Rule::exists('foods', 'id')->where('user_id', $this->user()->id),
            ],
        ];
    }
}
