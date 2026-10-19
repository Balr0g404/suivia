<?php

namespace App\Enums;

enum Emotion: string
{
    case Joie = 'joie';
    case Calme = 'calme';
    case Fatigue = 'fatigue';
    case Ennui = 'ennui';
    case Stress = 'stress';
    case Tristesse = 'tristesse';
    case Colere = 'colere';
    case Anxiete = 'anxiete';
    case Culpabilite = 'culpabilite';
    case Autre = 'autre';

    public function label(): string
    {
        return match ($this) {
            self::Joie => 'Joie',
            self::Calme => 'Calme',
            self::Fatigue => 'Fatigue',
            self::Ennui => 'Ennui',
            self::Stress => 'Stress',
            self::Tristesse => 'Tristesse',
            self::Colere => 'Colère',
            self::Anxiete => 'Anxiété',
            self::Culpabilite => 'Culpabilité',
            self::Autre => 'Autre',
        };
    }
}
