<?php

namespace App\Http\Requests;

use Carbon\CarbonInterface;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;

class SaveDoseRequest extends FormRequest
{
    private const TIME_FORMAT = 'Y-m-d\TH:i';

    /**
     * The time is optional when marking a planned dose (now by default), required for a free intake.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'taken_at' => [
                $this->route('treatment') !== null ? 'required' : 'nullable',
                'bail',
                'date_format:'.self::TIME_FORMAT,
                function (string $attribute, mixed $value, Closure $fail): void {
                    $parsed = Carbon::createFromFormat(self::TIME_FORMAT, (string) $value, (string) config('app.timezone'));

                    if ($parsed instanceof CarbonInterface && $parsed->greaterThan(now()->addMinutes(5))) {
                        $fail(__('L’heure ne peut pas être dans le futur.'));
                    }
                },
            ],
        ];
    }
}
