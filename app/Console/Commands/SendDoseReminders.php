<?php

namespace App\Console\Commands;

use App\Services\DoseReminders;
use App\Services\IntakeAvailability;
use Illuminate\Console\Command;

class SendDoseReminders extends Command
{
    protected $signature = 'treatments:remind';

    protected $description = 'Envoie les rappels des prises dues et prévient quand une prise ponctuelle redevient possible';

    public function handle(DoseReminders $reminders, IntakeAvailability $availability): int
    {
        $this->info($reminders->send(now()).' rappel(s) envoyé(s).');
        $this->info($availability->send(now()).' prise(s) de nouveau possible(s) signalée(s).');

        return self::SUCCESS;
    }
}
