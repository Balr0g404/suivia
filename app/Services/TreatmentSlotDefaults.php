<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class TreatmentSlotDefaults
{
    /** @var list<array{string, string}> */
    public const DEFAULTS = [
        ['Matin', '08:00'],
        ['Midi', '12:00'],
        ['Soir', '20:00'],
        ['Coucher', '22:30'],
    ];

    /** Gives a user the default slots they do not have yet (by name, whatever the case). */
    public static function seed(User $user): void
    {
        self::insertFor($user->id);
    }

    public static function insertFor(int $userId): void
    {
        foreach (self::DEFAULTS as [$name, $time]) {
            DB::table('treatment_slots')->insertOrIgnore([
                'user_id' => $userId,
                'name' => $name,
                'time' => $time,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    /** The default slot a time of day belongs to: before 11:00 Matin, 15:00 Midi, 22:00 Soir, then Coucher. */
    public static function nameForTime(string $time): string
    {
        return match (true) {
            $time < '11:00' => 'Matin',
            $time < '15:00' => 'Midi',
            $time < '22:00' => 'Soir',
            default => 'Coucher',
        };
    }
}
