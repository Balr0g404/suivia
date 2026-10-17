<?php

namespace App\Services\Import;

use DateTimeImmutable;
use DateTimeInterface;
use Illuminate\Support\Str;

class EntryNormalizer
{
    private const MIN_YEAR = 1990;

    private const MAX_YEAR = 2100;

    public function normalize(RawRow $raw): NormalizedEntry|Rejection
    {
        if ($raw->error !== null) {
            return new Rejection($raw->line, "valeur d’erreur de tableur ({$raw->error})");
        }

        $name = is_string($raw->name) ? trim($raw->name) : '';
        if ($name === '') {
            return new Rejection($raw->line, 'nom absent');
        }

        $quantity = $this->number($raw->quantity);
        if ($quantity === null || $quantity <= 0) {
            return new Rejection($raw->line, 'quantité absente ou nulle');
        }

        $kcal = $this->number($raw->kcal);
        if ($kcal === null) {
            return new Rejection($raw->line, 'kcal absentes');
        }

        if ($raw->date === null) {
            return new Rejection($raw->line, 'date absente');
        }

        $date = $this->date($raw->date);
        if ($date === null) {
            return new Rejection($raw->line, 'date invalide');
        }

        $density = round($kcal / $quantity * 100, 2);
        if ($density < 0 || $density > 900) {
            return new Rejection($raw->line, 'densité hors de 0–900 kcal/100 g');
        }

        return new NormalizedEntry(
            $raw->line,
            $name,
            $quantity,
            $density,
            $date,
            $this->label(is_string($raw->label) ? $raw->label : null),
        );
    }

    public function label(?string $label): ?string
    {
        $label = trim($label ?? '');

        if ($label === '') {
            return null;
        }

        return match (Str::lower(Str::ascii($label))) {
            'petit-dejeuner' => 'Petit-déjeuner',
            'dejeuner' => 'Déjeuner',
            'gouter' => 'Goûter',
            'diner' => 'Dîner',
            default => $label,
        };
    }

    private function number(mixed $value): ?float
    {
        if (is_int($value) || is_float($value)) {
            return (float) $value;
        }

        if (is_string($value)) {
            $text = str_replace(',', '.', trim($value));

            return is_numeric($text) ? (float) $text : null;
        }

        return null;
    }

    private function date(mixed $value): ?string
    {
        $date = match (true) {
            $value instanceof DateTimeInterface => DateTimeImmutable::createFromInterface($value),
            is_int($value) || is_float($value) => $this->fromSerial((float) $value),
            is_string($value) => $this->fromText(trim($value)),
            default => null,
        };

        if ($date === null) {
            return null;
        }

        $year = (int) $date->format('Y');

        return $year < self::MIN_YEAR || $year > self::MAX_YEAR ? null : $date->format('Y-m-d');
    }

    private function fromSerial(float $serial): ?DateTimeImmutable
    {
        if ($serial < 1 || $serial > 100000) {
            return null;
        }

        return (new DateTimeImmutable('1899-12-30'))->modify('+'.(int) floor($serial).' days');
    }

    private function fromText(string $text): ?DateTimeImmutable
    {
        foreach (['!Y-m-d', '!d/m/Y'] as $format) {
            $parsed = DateTimeImmutable::createFromFormat($format, $text);
            $errors = DateTimeImmutable::getLastErrors();

            if ($parsed !== false && ($errors === false || ($errors['warning_count'] === 0 && $errors['error_count'] === 0))) {
                return $parsed;
            }
        }

        return null;
    }
}
