<?php

namespace App\Enums;

use Illuminate\Support\Str;

enum Meal: string
{
    case PetitDejeuner = 'petit-dejeuner';
    case Dejeuner = 'dejeuner';
    case Gouter = 'gouter';
    case Diner = 'diner';
    case Autre = 'autre';

    public function label(): string
    {
        return match ($this) {
            self::PetitDejeuner => 'Petit-déjeuner',
            self::Dejeuner => 'Déjeuner',
            self::Gouter => 'Goûter',
            self::Diner => 'Dîner',
            self::Autre => 'Autre',
        };
    }

    /**
     * Files a free-text label under a meal; anything unknown goes to "autre".
     */
    public static function fromLabel(?string $label): self
    {
        $key = trim((string) preg_replace('/[\s-]+/', '-', Str::lower(Str::ascii(trim($label ?? '')))), '-');

        return match ($key) {
            'petit-dejeuner', 'petit-dej' => self::PetitDejeuner,
            'dejeuner' => self::Dejeuner,
            'gouter' => self::Gouter,
            'diner' => self::Diner,
            default => self::Autre,
        };
    }

    /**
     * Meal usually eaten at the given "HH:MM" time ("autre" is never suggested).
     */
    public static function suggestedAt(string $time): self
    {
        $hour = (int) substr($time, 0, 2);

        return match (true) {
            $hour < 11 => self::PetitDejeuner,
            $hour < 15 => self::Dejeuner,
            $hour < 18 => self::Gouter,
            default => self::Diner,
        };
    }
}
