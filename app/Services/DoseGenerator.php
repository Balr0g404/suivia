<?php

namespace App\Services;

use App\Models\Treatment;
use App\Models\TreatmentDose;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class DoseGenerator
{
    public function __construct(private readonly TreatmentSchedule $schedule) {}

    /**
     * Creates the missing pending doses of a treatment for `$days` days from `$from`.
     * Slots earlier than `$notBefore` are skipped. Returns how many doses were created.
     */
    public function generate(Treatment $treatment, CarbonInterface $from, int $days = 3, ?CarbonInterface $notBefore = null): int
    {
        $timezone = (string) config('app.timezone');
        $first = CarbonImmutable::createFromFormat('!Y-m-d', $from->format('Y-m-d'), $timezone);
        $created = 0;

        for ($offset = 0; $offset < $days; $offset++) {
            $day = $first->addDays($offset);

            if (! $this->schedule->occursOn($treatment, $day)) {
                continue;
            }

            foreach ($treatment->times as $time) {
                $due = CarbonImmutable::createFromFormat('Y-m-d H:i', $day->format('Y-m-d').' '.$time->time, $timezone);

                if ($notBefore !== null && $due->lessThan($notBefore)) {
                    continue;
                }

                $created += DB::table('treatment_doses')->insertOrIgnore([
                    'user_id' => $treatment->user_id,
                    'treatment_id' => $treatment->id,
                    'treatment_time_id' => $time->id,
                    'due_at' => $due->utc()->format('Y-m-d H:i:s'),
                    'status' => TreatmentDose::STATUS_PENDING,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        return $created;
    }

    /**
     * Rebuilds the future of a treatment after it changed: pending doses still to come are replaced,
     * what was taken or skipped (and anything already due) stays.
     */
    public function resync(Treatment $treatment): void
    {
        TreatmentDose::query()
            ->withoutGlobalScopes()
            ->where('treatment_id', $treatment->id)
            ->where('status', TreatmentDose::STATUS_PENDING)
            ->where('due_at', '>=', now()->utc())
            ->delete();

        $treatment->unsetRelation('times');
        $this->generate($treatment, now(), 3, now());
    }
}
