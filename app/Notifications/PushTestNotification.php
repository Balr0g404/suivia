<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

/** Sent from the settings page to check that this phone receives notifications. */
class PushTestNotification extends Notification
{
    /**
     * @return list<class-string>
     */
    public function via(object $notifiable): array
    {
        return [WebPushChannel::class];
    }

    public function toWebPush(object $notifiable, Notification $notification): WebPushMessage
    {
        return (new WebPushMessage)
            ->title('Suivia')
            ->body('Les notifications fonctionnent sur cet appareil.')
            ->icon('/icon-192.png')
            ->tag('push-test')
            ->data(['url' => route('settings.notifications.edit')]);
    }
}
