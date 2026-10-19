<?php

namespace App\Enums;

enum PreferenceKind: string
{
    case Gouts = 'gouts';
    case Aversions = 'aversions';
    case Inconfort = 'inconfort';
    case Peurs = 'peurs';

    public function label(): string
    {
        return match ($this) {
            self::Gouts => 'Goûts',
            self::Aversions => 'Aversions',
            self::Inconfort => 'Inconfort / allergie',
            self::Peurs => 'Peurs',
        };
    }
}
