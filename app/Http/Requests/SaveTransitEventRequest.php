<?php

namespace App\Http\Requests;

use App\Models\TransitEvent;
use Carbon\CarbonInterface;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class SaveTransitEventRequest extends FormRequest
{
    private const TIME_FORMAT = 'Y-m-d\TH:i';

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $event = $this->route('event');
        $existing = $event instanceof TransitEvent ? $event : null;
        $type = $existing !== null ? $existing->type : $this->input('type');

        $rules = [
            'type' => $existing !== null
                ? ['sometimes', Rule::in([$existing->type])]
                : ['required', Rule::in([TransitEvent::TYPE_VOID, TransitEvent::TYPE_STOOL])],
            'occurred_at' => ['bail', 'required', 'date_format:'.self::TIME_FORMAT, $this->notTooFarInTheFuture()],
            'comment' => ['nullable', 'string', 'max:1000'],
        ];

        if ($type === TransitEvent::TYPE_VOID) {
            $rules += [
                'urgency_level' => ['nullable', 'integer', 'between:0,4'],
                'leak' => ['nullable', 'boolean'],
                'asleep' => ['nullable', 'boolean'],
                'bristol' => ['prohibited'],
                'stool_urgent' => ['prohibited'],
                'straining_or_pain' => ['prohibited'],
                'blood' => ['prohibited'],
            ];
        } elseif ($type === TransitEvent::TYPE_STOOL) {
            $rules += [
                'bristol' => ['required', 'integer', 'between:1,7'],
                'stool_urgent' => ['nullable', 'boolean'],
                'straining_or_pain' => ['nullable', 'boolean'],
                'blood' => ['nullable', 'boolean'],
                'urgency_level' => ['prohibited'],
                'leak' => ['prohibited'],
                'asleep' => ['prohibited'],
            ];
        }

        return $rules;
    }

    private function notTooFarInTheFuture(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            $parsed = Carbon::createFromFormat(self::TIME_FORMAT, (string) $value, (string) config('app.timezone'));

            if ($parsed instanceof CarbonInterface && $parsed->greaterThan(now()->addMinutes(5))) {
                $fail(__('L’heure ne peut pas être dans le futur.'));
            }
        };
    }
}
