<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Str;

/**
 * The server posts to the endpoint a browser hands over: only the push services
 * of the browsers are accepted, or it could be pointed at an internal address.
 */
class PushServiceEndpoint implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! self::allows($value)) {
            $fail(__('Ce service de notifications n’est pas pris en charge.'));
        }
    }

    public static function allows(string $endpoint): bool
    {
        $parts = str_contains($endpoint, '\\') ? false : parse_url($endpoint);

        if (! is_array($parts)) {
            return false;
        }

        $host = Str::lower($parts['host'] ?? '');

        return ($parts['scheme'] ?? '') === 'https'
            && ! isset($parts['user'])
            && ! isset($parts['pass'])
            && ($parts['port'] ?? 443) === 443
            && preg_match('/\A[a-z0-9.-]+\z/', $host) === 1
            && Str::is(config()->array('push.services'), $host);
    }
}
