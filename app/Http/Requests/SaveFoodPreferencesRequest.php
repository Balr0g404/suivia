<?php

namespace App\Http\Requests;

use App\Enums\FoodGroup;
use App\Enums\PreferenceKind;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class SaveFoodPreferencesRequest extends FormRequest
{
    /**
     * `cells` maps food group => kind => free text; an empty text clears the cell.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'cells' => ['present', 'array'],
            'cells.*' => ['array'],
            'cells.*.*' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [function ($validator): void {
            $groups = array_map(fn (FoodGroup $group) => $group->value, FoodGroup::cases());
            $kinds = array_map(fn (PreferenceKind $kind) => $kind->value, PreferenceKind::cases());

            foreach ((array) $this->input('cells', []) as $group => $row) {
                if (! in_array($group, $groups, true)) {
                    $validator->errors()->add("cells.$group", __('Groupe inconnu.'));

                    continue;
                }

                foreach (array_keys((array) $row) as $kind) {
                    if (! in_array($kind, $kinds, true)) {
                        $validator->errors()->add("cells.$group.$kind", __('Colonne inconnue.'));
                    }
                }
            }
        }];
    }
}
