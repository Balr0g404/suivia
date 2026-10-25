<?php

namespace App\Services;

use App\Enums\Module;
use App\Models\TreatmentDose;
use App\Models\User;
use App\Notifications\IntakeAvailableNotification;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Log;
use Throwable;

class IntakeAvailability
{
    /**
     * Tells the people whose one-off medication may be taken again. Only the latest intake of a treatment counts
     * (a newer one pushes the deadline back), and each intake is announced once: it is reserved (notified_at)
     * before the notification goes out, like the dose reminders. A deadline older than the reminders'
     * staleness window is dropped (the scheduler was down). Returns how many people were notified.
     */
    public function send(CarbonInterface $now): int
    {
        $instant = $now->copy()->utc()->format('Y-m-d H:i:s');
        $oldest = $now->copy()->subHours(DoseReminders::STALE_AFTER_HOURS)->utc()->format('Y-m-d H:i:s');

        $ids = TreatmentDose::query()
            ->withoutGlobalScopes()
            ->join('treatments', 'treatments.id', '=', 'treatment_doses.treatment_id')
            ->join('users', 'users.id', '=', 'treatment_doses.user_id')
            ->whereNull('users.disabled_at')
            ->where(fn ($users) => $users
                ->whereNull('users.enabled_modules')
                ->orWhereRaw('users.enabled_modules::jsonb @> ?::jsonb', [json_encode([Module::Treatments->value])]))
            ->where('treatments.schedule', 'as_needed')
            ->where('treatments.remind', true)
            ->where('treatments.paused', false)
            ->whereNull('treatments.archived_at')
            ->whereNotNull('treatments.min_interval_minutes')
            ->whereNull('treatment_doses.due_at')
            ->where('treatment_doses.status', TreatmentDose::STATUS_TAKEN)
            ->whereNotNull('treatment_doses.taken_at')
            ->whereNull('treatment_doses.notified_at')
            ->whereRaw('treatment_doses.id = (select latest.id from treatment_doses latest where latest.treatment_id = treatment_doses.treatment_id and latest.due_at is null and latest.status = ? and latest.taken_at is not null order by latest.taken_at desc, latest.id desc limit 1)', [TreatmentDose::STATUS_TAKEN])
            ->whereRaw("treatment_doses.taken_at + (treatments.min_interval_minutes * interval '1 minute') <= ?", [$instant])
            ->whereRaw("treatment_doses.taken_at + (treatments.min_interval_minutes * interval '1 minute') > ?", [$oldest])
            ->orderBy('treatment_doses.taken_at')
            ->pluck('treatment_doses.id');

        $sent = 0;

        foreach ($ids as $id) {
            $reserved = TreatmentDose::query()
                ->withoutGlobalScopes()
                ->whereKey($id)
                ->whereNull('notified_at')
                ->update(['notified_at' => $instant]);

            if ($reserved === 0) {
                continue;
            }

            $dose = TreatmentDose::query()->withoutGlobalScopes()->whereKey($id)->first();
            $user = $dose === null ? null : User::query()->whereKey($dose->user_id)->first();

            if ($dose === null || $user === null) {
                continue;
            }

            try {
                $user->notify(new IntakeAvailableNotification($dose));
                $sent++;
            } catch (Throwable $exception) {
                Log::warning('Intake availability could not be sent', ['dose' => $id, 'error' => $exception::class]);
            }
        }

        return $sent;
    }
}
