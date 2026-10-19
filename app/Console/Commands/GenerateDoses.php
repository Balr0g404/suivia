<?php

namespace App\Console\Commands;

use App\Enums\Module;
use App\Models\Treatment;
use App\Models\User;
use App\Services\DoseGenerator;
use Illuminate\Console\Command;

class GenerateDoses extends Command
{
    protected $signature = 'treatments:generate';

    protected $description = 'Crée les prises attendues des prochains jours pour tous les traitements actifs';

    public function handle(DoseGenerator $generator): int
    {
        $created = 0;

        Treatment::query()
            ->withoutGlobalScopes()
            ->whereIn('user_id', User::query()->withModule(Module::Treatments)->select('id'))
            ->where('paused', false)
            ->whereNull('archived_at')
            ->where('schedule', '!=', 'as_needed')
            ->with('times')
            ->each(function (Treatment $treatment) use ($generator, &$created): void {
                $created += $generator->generate($treatment, now(), 3);
            });

        $this->info("{$created} prise(s) créée(s).");

        return self::SUCCESS;
    }
}
