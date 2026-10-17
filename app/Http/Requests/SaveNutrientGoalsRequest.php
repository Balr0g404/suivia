<?php

namespace App\Http\Requests;

use App\Enums\Nutrient;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SaveNutrientGoalsRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'goals' => ['present', 'array'],
            'goals.*' => ['nullable', 'array'],
            'goals.*.amount_g' => ['nullable', 'numeric', 'gt:0', 'max:2000', 'decimal:0,2'],
            'goals.*.type' => ['nullable', 'in:max,min,target'],
        ];
    }

    /**
     * @return list<callable(Validator): void>
     */
    public function after(): array
    {
        return [function (Validator $validator): void {
            $known = array_map(fn (Nutrient $nutrient) => $nutrient->value, Nutrient::cases());
            $goals = (array) $this->input('goals', []);

            if (array_diff(array_keys($goals), $known) !== []) {
                $validator->errors()->add('goals', 'Nutriment inconnu.');
            }

            foreach ($goals as $nutrient => $goal) {
                if (is_array($goal) && ($goal['amount_g'] ?? null) !== null && ($goal['type'] ?? null) === null) {
                    $validator->errors()->add("goals.{$nutrient}.type", 'Choisissez plafond, minimum ou cible.');
                }
            }
        }];
    }
}
