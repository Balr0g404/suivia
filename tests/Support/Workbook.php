<?php

namespace Tests\Support;

use DateTimeImmutable;
use DateTimeInterface;
use OpenSpout\Common\Entity\Cell;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Writer\XLSX\Writer;
use ZipArchive;

final class Workbook
{
    public const HEADER = ['Aliment', 'Quantité (g)', 'Kcal', 'Date', 'Repas'];

    /**
     * @param  array<string, list<list<mixed>>>  $sheets  sheet name => rows (a "Y-m-d" string in a date column is written as a real date when wrapped in DateTimeImmutable by the caller)
     */
    public static function write(array $sheets): string
    {
        $directory = self::directory();
        $path = $directory.'/'.uniqid('workbook-', true).'.xlsx';

        $writer = new Writer;
        $writer->openToFile($path);

        $first = true;
        foreach ($sheets as $name => $rows) {
            $sheet = $first ? $writer->getCurrentSheet() : $writer->addNewSheetAndMakeItCurrent();
            $sheet->setName($name);
            $first = false;

            $dateStyle = (new Style)->withFormat('yyyy-mm-dd');

            foreach ($rows as $row) {
                $writer->addRow(new Row(array_map(
                    fn (mixed $value) => $value instanceof DateTimeInterface
                        ? Cell::fromValue($value, $dateStyle)
                        : Cell::fromValue($value),
                    array_values($row),
                )));
            }
        }

        $writer->close();

        return $path;
    }

    public static function date(string $iso): DateTimeImmutable
    {
        return new DateTimeImmutable($iso);
    }

    /**
     * Turns the (inline string) cell holding $marker into a spreadsheet error cell such as "#REF!".
     */
    public static function injectError(string $path, string $marker, string $error): void
    {
        $zip = new ZipArchive;
        $zip->open($path);

        for ($index = 0; $index < $zip->numFiles; $index++) {
            $name = (string) $zip->getNameIndex($index);
            if (! str_starts_with($name, 'xl/worksheets/sheet')) {
                continue;
            }

            $xml = (string) $zip->getFromIndex($index);
            $patched = preg_replace(
                '/<c([^>]*?) t="inlineStr"([^>]*)><is><t[^>]*>'.preg_quote($marker, '/').'<\/t><\/is><\/c>/',
                '<c$1 t="e"$2><v>'.$error.'</v></c>',
                $xml,
            );

            if ($patched !== null && $patched !== $xml) {
                $zip->addFromString($name, $patched);
            }
        }

        $zip->close();
    }

    public static function cleanup(): void
    {
        foreach (glob(self::directory().'/*.xlsx') ?: [] as $file) {
            @unlink($file);
        }
    }

    private static function directory(): string
    {
        $directory = sys_get_temp_dir().'/suivia-import-tests';

        if (! is_dir($directory)) {
            mkdir($directory, 0777, true);
        }

        return $directory;
    }
}
