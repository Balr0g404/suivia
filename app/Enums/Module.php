<?php

namespace App\Enums;

enum Module: string
{
    case Journal = 'journal';
    case Emotions = 'emotions';
    case Transit = 'transit';
    case Treatments = 'treatments';
    case Weight = 'weight';

    public function label(): string
    {
        return match ($this) {
            self::Journal => 'Alimentation',
            self::Emotions => 'Émotions',
            self::Transit => 'Transit',
            self::Treatments => 'Traitements',
            self::Weight => 'Poids',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Journal => 'Journal des repas, aliments, budget calorique et statistiques.',
            self::Emotions => 'Associer une émotion à chaque prise alimentaire.',
            self::Transit => 'Mictions, selles, interventions et statistiques.',
            self::Treatments => 'Prises de médicaments et rappels.',
            self::Weight => 'Pesées, IMC et objectif de poids.',
        };
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_map(fn (self $module) => $module->value, self::cases());
    }
}
