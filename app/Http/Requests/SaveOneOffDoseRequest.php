<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;

class SaveOneOffDoseRequest extends SaveDoseRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return parent::rules() + [
            'name' => ['required', 'string', 'max:120'],
            'dose' => ['nullable', 'string', 'max:120'],
        ];
    }
}
