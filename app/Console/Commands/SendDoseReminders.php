<?php

namespace App\Console\Commands;

use App\Services\DoseReminders;
use Illuminate\Console\Command;

class SendDoseReminders extends Command
{
    protected $signature = 'treatments:remind';

    protected $description = 'Envoie les rappels des prises dues et non marquées comme faites';

    public function handle(DoseReminders $reminders): int
    {
        $this->info($reminders->send(now()).' rappel(s) envoyé(s).');

        return self::SUCCESS;
    }
}
