<?php

namespace App\Services;

use App\Enums\Module;
use App\Models\TreatmentDose;
use App\Models\User;
use App\Notifications\DoseReminderNotification;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Log;
use Throwable;

class DoseReminders
{
    /** A reminder later than this after its time is dropped (the scheduler was down). */
    public const STALE_AFTER_HOURS = 6;

    /**
     * Notifies the doses whose reminder time has come and that are still pending. Each dose is reminded
     * once: it is reserved (notified_at) before the notification goes out, so two overlapping runs, a restart
     * or a failure never send it twice. Returns how many doses were reminded.
     */
    public function send(CarbonInterface $now): int
    {
        $instant = $now->copy()->utc()->format('Y-m-d H:i:s');
        $oldest = $now->copy()->subHours(self::STALE_AFTER_HOURS)->utc()->format('Y-m-d H:i:s');

        $ids = TreatmentDose::query()
            ->withoutGlobalScopes()
            ->join('treatments', 'treatments.id', '=', 'treatment_doses.treatment_id')
            ->join('users', 'users.id', '=', 'treatment_doses.user_id')
            ->whereNull('users.disabled_at')
            ->where(fn ($users) => $users
                ->whereNull('users.enabled_modules')
                ->orWhereRaw('users.enabled_modules::jsonb @> ?::jsonb', [json_encode([Module::Treatments->value])]))
            ->where('treatment_doses.status', TreatmentDose::STATUS_PENDING)
            ->whereNull('treatment_doses.notified_at')
            ->whereNotNull('treatment_doses.due_at')
            ->where('treatments.remind', true)
            ->where('treatments.paused', false)
            ->whereNull('treatments.archived_at')
            ->whereRaw('(treatments.ends_on IS NULL OR treatments.ends_on >= (treatment_doses.due_at AT TIME ZONE ?)::date)', [(string) config('app.timezone')])
            ->whereRaw("treatment_doses.due_at + (treatments.reminder_delay_minutes * interval '1 minute') <= ?", [$instant])
            ->whereRaw("treatment_doses.due_at + (treatments.reminder_delay_minutes * interval '1 minute') > ?", [$oldest])
            ->orderBy('treatment_doses.due_at')
            ->pluck('treatment_doses.id');

        $sent = 0;

        foreach ($ids as $id) {
            $reserved = TreatmentDose::query()
                ->withoutGlobalScopes()
                ->whereKey($id)
                ->whereNull('notified_at')
                ->where('status', TreatmentDose::STATUS_PENDING)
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
                $user->notify(new DoseReminderNotification($dose));
                $sent++;
            } catch (Throwable $exception) {
                Log::warning('Dose reminder could not be sent', ['dose' => $id, 'error' => $exception::class]);
            }
        }

        return $sent;
    }
}
