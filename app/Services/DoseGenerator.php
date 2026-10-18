<?php

namespace App\Services;

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class DoseGenerator
{
    /** How many days after today are prepared (and shown) in advance. */
    public const DAYS_AHEAD = 3;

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
     * Makes sure the doses of today and the next days exist for every active treatment of a user
     * (the nightly job normally did it; this covers a treatment created since).
     */
    public function ensureFor(User $user, CarbonInterface $day): void
    {
        $today = now()->format('Y-m-d');
        $date = $day->format('Y-m-d');

        // Only today and the next days: a past day is history, a far day is not planned yet.
        if ($date < $today || $date > now()->addDays(self::DAYS_AHEAD)->format('Y-m-d')) {
            return;
        }

        Treatment::query()
            ->withoutGlobalScopes()
            ->where('user_id', $user->id)
            ->where('paused', false)
            ->whereNull('archived_at')
            ->where('schedule', '!=', 'as_needed')
            ->with('times')
            ->each(fn (Treatment $treatment) => $this->generate($treatment, $day, 1, $date === $today ? now() : null));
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
