<?php

namespace App\Enums;

enum Nutrient: string
{
    case Protein = 'protein';
    case Carbs = 'carbs';
    case Sugars = 'sugars';
    case Fat = 'fat';
    case SaturatedFat = 'saturated_fat';
    case Fiber = 'fiber';
    case Salt = 'salt';

    /** Per-100g column on `foods` and `food_entries`. */
    public function column(): string
    {
        return "{$this->value}_per_100g";
    }

    public function label(): string
    {
        return match ($this) {
            self::Protein => 'Protéines',
            self::Carbs => 'Glucides',
            self::Sugars => 'Sucres',
            self::Fat => 'Lipides',
            self::SaturatedFat => 'Graisses saturées',
            self::Fiber => 'Fibres',
            self::Salt => 'Sel',
        };
    }

    /** Goal type proposed by default: max, min or target. */
    public function defaultGoalType(): string
    {
        return match ($this) {
            self::Sugars, self::SaturatedFat, self::Salt => 'max',
            self::Protein, self::Fiber => 'min',
            self::Carbs, self::Fat => 'target',
        };
    }

    /**
     * @return list<string>
     */
    public static function columns(): array
    {
        return array_map(fn (self $nutrient) => $nutrient->column(), self::cases());
    }
}
