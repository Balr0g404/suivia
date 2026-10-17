<?php

namespace App\Services\Import;

use Generator;
use OpenSpout\Common\Entity\Cell;
use OpenSpout\Common\Entity\Cell\ErrorCell;
use OpenSpout\Common\Entity\Cell\FormulaCell;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Reader\XLSX\Options;
use OpenSpout\Reader\XLSX\Reader;
use OpenSpout\Reader\XLSX\Sheet;
use Throwable;

class SpreadsheetReader
{
    public const SHEET = 'Sauvegarde';

    /** Property => header title (compared trimmed and case-insensitively). */
    private const COLUMNS = [
        'name' => 'Aliment',
        'quantity' => 'Quantité (g)',
        'kcal' => 'Kcal',
        'date' => 'Date',
        'label' => 'Repas',
    ];

    /**
     * @return Generator<int, RawRow>
     */
    public function rows(string $path): Generator
    {
        if (! is_file($path)) {
            throw new ImportException("Fichier introuvable : {$path}");
        }

        $reader = new Reader(new Options(SHOULD_PRESERVE_EMPTY_ROWS: true));

        try {
            $reader->open($path);
        } catch (Throwable $e) {
            throw new ImportException('Fichier illisible : '.$e->getMessage(), 0, $e);
        }

        try {
            foreach ($reader->getSheetIterator() as $sheet) {
                if ($sheet->getName() === self::SHEET) {
                    yield from $this->readSheet($sheet);

                    return;
                }
            }

            throw new ImportException('Feuille « '.self::SHEET.' » introuvable.');
        } finally {
            $reader->close();
        }
    }

    /**
     * @return Generator<int, RawRow>
     */
    private function readSheet(Sheet $sheet): Generator
    {
        $columns = null;
        $line = 0;

        foreach ($sheet->getRowIterator() as $row) {
            $line++;

            if ($this->isBlank($row)) {
                continue;
            }

            if ($columns === null) {
                $columns = $this->mapHeader($row);

                continue;
            }

            $error = null;
            $values = [];
            foreach ($columns as $property => $index) {
                $cell = $row->cells[$index] ?? null;

                if ($cell instanceof ErrorCell) {
                    $error ??= $cell->getRawValue();
                    $values[$property] = null;

                    continue;
                }

                $values[$property] = $this->value($cell);
            }

            yield new RawRow(
                $line,
                $values['name'],
                $values['quantity'],
                $values['kcal'],
                $values['date'],
                $values['label'],
                $error,
            );
        }

        if ($columns === null) {
            throw new ImportException('La feuille « '.self::SHEET.' » est vide.');
        }
    }

    /**
     * @return array<string, int> property => column index
     */
    private function mapHeader(Row $row): array
    {
        $titles = [];
        foreach ($row->cells as $index => $cell) {
            $titles[mb_strtolower(trim((string) $this->value($cell)))] = $index;
        }

        $columns = [];
        foreach (self::COLUMNS as $property => $title) {
            $index = $titles[mb_strtolower($title)] ?? null;

            if ($index === null) {
                throw new ImportException("Colonne « {$title} » introuvable dans la feuille « ".self::SHEET.' ».');
            }

            $columns[$property] = $index;
        }

        return $columns;
    }

    private function isBlank(Row $row): bool
    {
        foreach ($row->cells as $cell) {
            $value = $this->value($cell);

            if ($value !== null && (! is_string($value) || trim($value) !== '')) {
                return false;
            }
        }

        return true;
    }

    private function value(?Cell $cell): mixed
    {
        if ($cell === null || $cell instanceof ErrorCell) {
            return null;
        }

        $value = $cell instanceof FormulaCell ? $cell->getComputedValue() : $cell->getValue();

        return is_string($value) && trim($value) === '' ? null : $value;
    }
}
