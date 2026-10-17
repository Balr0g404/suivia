<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\Import\HistoryImporter;
use App\Services\Import\ImportException;
use App\Services\Import\ImportReport;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class ImportSpreadsheet extends Command
{
    protected $signature = 'diet:import-spreadsheet
        {path : Chemin du classeur .xlsx (feuille « Sauvegarde »)}
        {--user= : E-mail du compte cible (obligatoire si plusieurs comptes)}
        {--dry-run : Calcule et affiche le rapport sans rien écrire}';

    protected $description = 'Importe l’historique d’un classeur de suivi dans le journal et le carnet d’aliments';

    public function handle(HistoryImporter $importer): int
    {
        $user = $this->resolveUser();

        if ($user === null) {
            return self::FAILURE;
        }

        try {
            $report = $importer->import($user, (string) $this->argument('path'), (bool) $this->option('dry-run'));
        } catch (ImportException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $this->report($report);

        return self::SUCCESS;
    }

    private function resolveUser(): ?User
    {
        $email = $this->option('user');

        if (is_string($email) && $email !== '') {
            $user = User::query()->where('email', Str::lower(trim($email)))->first();

            if ($user === null) {
                $this->error("Aucun compte avec l’e-mail {$email}.");
            }

            return $user;
        }

        $count = User::query()->count();

        if ($count === 0) {
            $this->error('Aucun compte : créez-en un avant d’importer.');

            return null;
        }

        if ($count > 1) {
            $this->error('Plusieurs comptes existent : précisez le compte cible avec --user=<e-mail>.');

            return null;
        }

        return User::query()->first();
    }

    private function report(ImportReport $report): void
    {
        if ($report->dryRun) {
            $this->warn('Simulation : aucune donnée écrite.');
        }

        $this->line("Lignes lues : {$report->linesRead}");
        $this->line("Importées : {$report->imported}");
        $this->line("Déjà présentes : {$report->alreadyPresent}");
        $this->line('Écartées : '.count($report->rejections));

        foreach ($report->rejections as $rejection) {
            $this->line("  ligne {$rejection->line} : {$rejection->reason}");
        }

        $this->line("Aliments créés : {$report->foodsCreated}");
        $this->line("Aliments existants reliés : {$report->foodsLinked}");

        if ($report->variants !== []) {
            $this->line('Variantes orthographiques proches (nettoyage manuel) :');

            foreach ($report->variants as $names) {
                $this->line(' - '.implode(' / ', $names));
            }
        }
    }
}
