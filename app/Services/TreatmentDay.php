<?php

namespace App\Services;

use App\Models\Scopes\OwnedByUserScope;
use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\TreatmentSlot;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;

class TreatmentDay
{
    /**
     * @return array{
     *     slots: list<array{id: int, name: string, time: string}>,
     *     doses: list<array<string, mixed>>,
     *     summary: array{expected: int, taken: int, skipped: int, pending: int},
     *     asNeeded: list<array<string, mixed>>
     * }
     */
    public function forDate(User $user, CarbonInterface $date): array
    {
        $timezone = (string) config('app.timezone');
        $start = Carbon::createFromFormat('!Y-m-d', $date->format('Y-m-d'), $timezone) ?? Carbon::now($timezone)->startOfDay();
        $end = $start->copy()->addDay()->startOfDay();

        $doses = TreatmentDose::query()
            ->withoutGlobalScope(OwnedByUserScope::class)
            ->where('user_id', $user->id)
            ->whereNotNull('due_at')
            ->where('due_at', '>=', $start->copy()->utc())
            ->where('due_at', '<', $end->copy()->utc())
            ->with(['treatment' => fn ($query) => $query->withoutGlobalScopes(), 'treatmentTime'])
            ->orderBy('due_at')
            ->orderBy('id')
            ->get();

        $oneOffs = Treatment::query()
            ->withoutGlobalScope(OwnedByUserScope::class)
            ->where('user_id', $user->id)
            ->where('schedule', 'as_needed')
            ->where('paused', false)
            ->whereNull('archived_at')
            ->orderBy('name')
            ->get();

        $lastTaken = $this->lastTaken(array_values($oneOffs->modelKeys()));

        $asNeeded = array_values($oneOffs
            ->map(fn (Treatment $treatment): array => [
                'id' => $treatment->id,
                'name' => $treatment->name,
                'dose' => $treatment->dose,
                'min_interval_minutes' => $treatment->min_interval_minutes,
                'last_taken_at' => $lastTaken[$treatment->id] ?? null,
                'available_at' => $this->availableAt($lastTaken[$treatment->id] ?? null, $treatment->min_interval_minutes),
                'intakes' => array_values(TreatmentDose::query()
                    ->withoutGlobalScope(OwnedByUserScope::class)
                    ->where('treatment_id', $treatment->id)
                    ->whereNull('due_at')
                    ->where('taken_at', '>=', $start->copy()->utc())
                    ->where('taken_at', '<', $end->copy()->utc())
                    ->orderBy('taken_at')
                    ->get()
                    ->map(fn (TreatmentDose $dose): array => ['id' => $dose->id, 'time' => $dose->taken_at?->format('H:i')])
                    ->all()),
            ])
            ->all());

        $count = fn (string $status): int => $doses->where('status', $status)->count();

        return [
            'slots' => array_values($user->treatmentSlots()->orderBy('time')->orderBy('name')->get()
                ->map(fn (TreatmentSlot $slot): array => ['id' => $slot->id, 'name' => $slot->name, 'time' => $slot->time])->all()),
            'doses' => array_values($doses->map(fn (TreatmentDose $dose): array => $this->serialise($dose))->all()),
            'summary' => [
                'expected' => $doses->count(),
                'taken' => $count(TreatmentDose::STATUS_TAKEN),
                'skipped' => $count(TreatmentDose::STATUS_SKIPPED),
                'pending' => $count(TreatmentDose::STATUS_PENDING),
            ],
            'asNeeded' => $asNeeded,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serialise(TreatmentDose $dose): array
    {
        return [
            'id' => $dose->id,
            'treatment_id' => $dose->treatment_id,
            'name' => $dose->treatment->name,
            'dose' => data_get($dose, 'treatmentTime.dose') ?? $dose->treatment->dose,
            'slot_id' => $dose->treatmentTime?->slot_id,
            'time' => $dose->due_at?->format('H:i'),
            'status' => $dose->status,
            'taken_at' => $dose->taken_at?->format('Y-m-d\TH:i'),
            'taken_time' => $dose->taken_at?->format('H:i'),
            'overdue' => $dose->status === TreatmentDose::STATUS_PENDING && $dose->due_at !== null && $dose->due_at->isPast(),
            'late_minutes' => $dose->status === TreatmentDose::STATUS_PENDING && $dose->due_at !== null && $dose->due_at->isPast()
                ? (int) $dose->due_at->diffInMinutes(now(), true)
                : null,
        ];
    }

    /**
     * The latest intake of each one-off treatment, whatever the day (a delay runs past midnight), as ISO 8601
     * in the application time zone.
     *
     * @param  list<int|string>  $treatmentIds
     * @return array<int, string>
     */
    private function lastTaken(array $treatmentIds): array
    {
        if ($treatmentIds === []) {
            return [];
        }

        return TreatmentDose::query()
            ->withoutGlobalScope(OwnedByUserScope::class)
            ->selectRaw('distinct on (treatment_id) treatment_id, taken_at')
            ->whereIn('treatment_id', $treatmentIds)
            ->whereNull('due_at')
            ->where('status', TreatmentDose::STATUS_TAKEN)
            ->whereNotNull('taken_at')
            ->orderBy('treatment_id')
            ->orderByDesc('taken_at')
            ->get()
            ->mapWithKeys(fn (TreatmentDose $dose): array => [$dose->treatment_id => $this->iso($dose->taken_at)])
            ->all();
    }

    private function availableAt(?string $lastTaken, ?int $minIntervalMinutes): ?string
    {
        if ($lastTaken === null || $minIntervalMinutes === null) {
            return null;
        }

        return $this->iso(Carbon::parse($lastTaken)->addMinutes($minIntervalMinutes));
    }

    private function iso(CarbonInterface $instant): string
    {
        return $instant->copy()->setTimezone((string) config('app.timezone'))->toIso8601String();
    }
}
