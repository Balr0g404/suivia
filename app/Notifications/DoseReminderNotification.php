<?php

namespace App\Notifications;

use App\Models\TreatmentDose;
use App\Models\User;
use App\Services\DoseReminders;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

class DoseReminderNotification extends Notification
{
    public function __construct(public readonly TreatmentDose $dose) {}

    /**
     * @return list<class-string|string>
     */
    public function via(object $notifiable): array
    {
        return $notifiable instanceof User && $notifiable->pushSubscriptions()->exists()
            ? ['database', WebPushChannel::class]
            : ['database'];
    }

    public function toWebPush(object $notifiable, Notification $notification): WebPushMessage
    {
        $data = $this->toArray($notifiable);

        return (new WebPushMessage)
            ->title((string) $data['title'])
            ->body((string) $data['message'])
            ->icon('/icon-192.png')
            ->tag('dose-'.$this->dose->id)
            ->options(['TTL' => DoseReminders::STALE_AFTER_HOURS * 3600, 'urgency' => 'high'])
            ->data(['url' => $data['url']]);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $date = $this->dose->due_at?->toDateString();

        return [
            'kind' => 'dose_reminder',
            'title' => 'Rappel de prise',
            'message' => $this->message($notifiable),
            'url' => $date === null ? route('treatments.show') : route('treatments.show', $date),
            'dose_id' => $this->dose->id,
        ];
    }

    private function message(object $notifiable): string
    {
        if ($notifiable instanceof User && $notifiable->getAttribute('hide_medication_names') === true) {
            return 'Vous avez une prise à effectuer';
        }

        $treatment = $this->dose->treatment()->withoutGlobalScopes()->firstOrFail();
        $dose = data_get($this->dose->treatmentTime()->first(), 'dose') ?? $treatment->dose;
        $label = trim($treatment->name.' '.($dose ?? ''));

        return $this->dose->due_at === null ? $label : "{$label} ({$this->dose->due_at->format('H:i')})";
    }
}
