<?php

namespace App\Enums;

enum FoodGroup: string
{
    case Laitiers = 'laitiers';
    case Viandes = 'viandes';
    case Poissons = 'poissons';
    case Oeufs = 'oeufs';
    case Feculents = 'feculents';
    case Legumes = 'legumes';
    case Fruits = 'fruits';
    case Oleagineux = 'oleagineux';
    case Boissons = 'boissons';
    case MatieresGrasses = 'matieres-grasses';
    case ProduitsSucres = 'produits-sucres';
    case Condiments = 'condiments';
    case Autres = 'autres';

    public function label(): string
    {
        return match ($this) {
            self::Laitiers => 'Produits laitiers & fromages',
            self::Viandes => 'Viandes',
            self::Poissons => 'Poissons',
            self::Oeufs => 'Œufs',
            self::Feculents => 'Féculents',
            self::Legumes => 'Légumes',
            self::Fruits => 'Fruits',
            self::Oleagineux => 'Fruits oléagineux',
            self::Boissons => 'Boissons',
            self::MatieresGrasses => 'Matières grasses',
            self::ProduitsSucres => 'Produits sucrés',
            self::Condiments => 'Condiments',
            self::Autres => 'Autres',
        };
    }
}
