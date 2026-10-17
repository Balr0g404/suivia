<?php

namespace App\Http\Requests;

use App\Enums\Nutrient;
use App\Models\Food;
use App\Rules\Gtin;
use App\Services\FoodDuplicateGuard;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SaveFoodRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $amount = ['nullable', 'numeric', 'between:0,100', 'decimal:0,2'];

        return [
            'name' => ['required', 'string', 'max:120'],
            'brand' => ['nullable', 'string', 'max:120'],
            'barcode' => ['nullable', 'string', new Gtin],
            'source' => ['sometimes', 'in:manual,scan'],
            'kcal_per_100g' => ['required', 'numeric', 'between:0,900', 'decimal:0,2'],
            ...array_fill_keys(Nutrient::columns(), $amount),
            'confirm_duplicate' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return list<callable(Validator): void>
     */
    public function after(): array
    {
        return [fn (Validator $validator) => $this->checkConsistencyAndDuplicates($validator)];
    }

    /**
     * Validated food data without the confirmation flag.
     *
     * @return array<string, mixed>
     */
    public function foodData(): array
    {
        return collect($this->validated())->except('confirm_duplicate')->all();
    }

    private function checkConsistencyAndDuplicates(Validator $validator): void
    {
        if ($validator->errors()->isNotEmpty()) {
            return;
        }

        $data = $this->foodData();
        $filled = fn (string $column): bool => ($data[$column] ?? null) !== null;

        foreach ([['sugars_per_100g', 'carbs_per_100g', 'Les sucres ne peuvent pas dépasser les glucides.'], ['saturated_fat_per_100g', 'fat_per_100g', 'Les graisses saturées ne peuvent pas dépasser les lipides.']] as [$part, $whole, $message]) {
            if ($filled($part) && $filled($whole) && (float) $data[$part] > (float) $data[$whole]) {
                $validator->errors()->add($part, $message);
            }
        }

        $guard = app(FoodDuplicateGuard::class);
        $ignore = $this->route('food') instanceof Food ? $this->route('food')->id : null;

        $owner = $guard->barcodeOwner($this->user(), $data['barcode'] ?? null, $ignore);
        if ($owner !== null) {
            $validator->errors()->add('barcode', "Ce code-barres est déjà associé à « {$owner->name} ».");

            return;
        }

        if (! $this->boolean('confirm_duplicate')) {
            $twin = $guard->identicalTable($this->user(), $data, $ignore);

            if ($twin !== null) {
                $validator->errors()->add('duplicate', "Un aliment au tableau identique existe : {$twin->name}. Confirmez pour créer quand même.");
            }
        }
    }
}
