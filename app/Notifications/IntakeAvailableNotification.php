<?php

namespace App\Notifications;

use App\Models\TreatmentDose;
use App\Models\User;
use App\Services\DoseReminders;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

/** A one-off medication may be taken again: the minimum delay since its latest intake is over. */
class IntakeAvailableNotification extends Notification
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
            ->tag('intake-'.$this->dose->id)
            ->options(['TTL' => DoseReminders::STALE_AFTER_HOURS * 3600, 'urgency' => 'high'])
            ->data(['url' => $data['url']]);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'kind' => 'intake_available',
            'title' => 'Prise possible',
            'message' => $this->message($notifiable),
            'url' => route('treatments.show'),
            'dose_id' => $this->dose->id,
        ];
    }

    private function message(object $notifiable): string
    {
        if ($notifiable instanceof User && $notifiable->getAttribute('hide_medication_names') === true) {
            return 'Une prise est de nouveau possible';
        }

        $treatment = $this->dose->treatment()->withoutGlobalScopes()->firstOrFail();

        return "{$treatment->name} : prochaine prise possible";
    }
}
