<?php

namespace App\Http\Requests;

use App\Models\TreatmentSlot;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class SaveTreatmentSlotRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $slot = $this->route('slot');

        return [
            'name' => [
                'required', 'string', 'min:1', 'max:40',
                // One name per person, whatever the case: "matin" is "Matin".
                function (string $attribute, mixed $value, Closure $fail) use ($slot): void {
                    $same = TreatmentSlot::query()->whereRaw('lower(name) = ?', [mb_strtolower((string) $value)]);

                    if ($slot instanceof TreatmentSlot) {
                        $same->whereKeyNot($slot->getKey());
                    }

                    if ($same->exists()) {
                        $fail(__('validation.unique', ['attribute' => $attribute]));
                    }
                },
            ],
            'time' => ['required', 'date_format:H:i'],
        ];
    }
}
