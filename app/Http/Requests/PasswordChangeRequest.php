<?php

namespace App\Http\Requests;

use App\Concerns\PasswordValidationRules;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Hash;

class PasswordChangeRequest extends FormRequest
{
    use PasswordValidationRules;

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'password' => [
                ...$this->passwordRules(),
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (Hash::check((string) $value, $this->user()->password)) {
                        $fail(__('Le nouveau mot de passe doit être différent du mot de passe temporaire.'));
                    }
                },
            ],
        ];
    }
}
