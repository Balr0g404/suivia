<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\TreatmentTime;
use App\Models\User;
use App\Notifications\DoseReminderNotification;
use GuzzleHttp\Psr7\Request;
use GuzzleHttp\Psr7\Response;
use Illuminate\Support\Carbon;
use Minishlink\WebPush\MessageSentReport;
use Minishlink\WebPush\SubscriptionInterface;
use Minishlink\WebPush\WebPush;
use NotificationChannels\WebPush\WebPushChannel;

/**
 * A WebPush that records what it is asked to send and answers with the status code of each endpoint.
 */
function fakeWebPush(array $statuses = []): object
{
    $fake = new class($statuses) extends WebPush
    {
        /** @var list<array{endpoint: string, payload: ?string}> */
        public array $sent = [];

        /** @var list<array<string, mixed>> */
        public array $options = [];

        /** @param array<string, int> $statuses */
        public function __construct(private array $statuses) {}

        public function queueNotification(SubscriptionInterface $subscription, ?string $payload = null, array $options = [], array $auth = []): void
        {
            $this->sent[] = ['endpoint' => $subscription->getEndpoint(), 'payload' => $payload];
            $this->options[] = $options;
        }

        public function flush(?int $batchSize = null): Generator
        {
            foreach ($this->sent as $item) {
                $status = $this->statuses[$item['endpoint']] ?? 201;

                yield new MessageSentReport(new Request('POST', $item['endpoint']), new Response($status), $status < 300, 'reason');
            }
        }
    };

    app()->when(WebPushChannel::class)->needs(WebPush::class)->give(fn () => $fake);

    return $fake;
}

function reminderDose(User $user, string $name = 'Bilastine'): TreatmentDose
{
    $treatment = Treatment::factory()->for($user)->create(['name' => $name, 'dose' => '20 mg']);
    $time = TreatmentTime::factory()->for($treatment)->create(['time' => '21:00']);

    return TreatmentDose::factory()->for($treatment)->for($time, 'treatmentTime')
        ->dueAt(Carbon::parse('2026-10-20 21:00', 'Europe/Paris'))->create();
}

it('only uses the database channel when the person has no device', function () {
    $user = User::factory()->create();

    expect((new DoseReminderNotification(reminderDose($user)))->via($user))->toBe(['database']);
});

it('sends the reminder to the devices of the person, and only them', function () {
    $user = User::factory()->create();
    $user->updatePushSubscription('https://web.push.apple.com/mine', 'k', 'a');
    User::factory()->create()->updatePushSubscription('https://web.push.apple.com/theirs', 'k', 'a');
    $fake = fakeWebPush();

    $user->notify(new DoseReminderNotification(reminderDose($user)));

    expect(array_column($fake->sent, 'endpoint'))->toBe(['https://web.push.apple.com/mine']);

    $payload = json_decode($fake->sent[0]['payload'], true);

    expect($payload['title'])->toBe('Rappel de prise')
        ->and($payload['body'])->toBe('Bilastine 20 mg (21:00)')
        ->and($payload['data']['url'])->toBe(route('treatments.show', '2026-10-20'));
});

it('hides the medication name on the lock screen when asked', function () {
    $user = User::factory()->create(['hide_medication_names' => true]);
    $user->updatePushSubscription('https://web.push.apple.com/mine', 'k', 'a');
    $fake = fakeWebPush();

    $user->notify(new DoseReminderNotification(reminderDose($user)));

    expect($fake->sent[0]['payload'])->not->toContain('Bilastine')
        ->and(json_decode($fake->sent[0]['payload'], true)['body'])->toBe('Vous avez une prise à effectuer');
});

it('forgets an expired device and still reaches the others', function () {
    $user = User::factory()->create();
    $user->updatePushSubscription('https://web.push.apple.com/old', 'k', 'a');
    $user->updatePushSubscription('https://web.push.apple.com/new', 'k', 'a');
    $fake = fakeWebPush(['https://web.push.apple.com/old' => 410]);

    $user->notify(new DoseReminderNotification(reminderDose($user)));

    expect(count($fake->sent))->toBe(2)
        ->and($user->pushSubscriptions()->pluck('endpoint')->all())->toBe(['https://web.push.apple.com/new'])
        ->and($user->notifications()->count())->toBe(1);
});

it('lets a reminder expire with the six hour window and sends it urgently', function () {
    $user = User::factory()->create();
    $user->updatePushSubscription('https://web.push.apple.com/mine', 'k', 'a');
    $fake = fakeWebPush();

    $user->notify(new DoseReminderNotification(reminderDose($user)));

    expect($fake->options[0])->toMatchArray(['TTL' => 6 * 3600, 'urgency' => 'high']);
});

it('ignores a stored device that is not on a push service', function () {
    $user = User::factory()->create();
    $user->updatePushSubscription('https://postgres.internal/x', 'k', 'a');
    $user->updatePushSubscription('https://web.push.apple.com/mine', 'k', 'a');
    $fake = fakeWebPush();

    $user->notify(new DoseReminderNotification(reminderDose($user)));

    expect(array_column($fake->sent, 'endpoint'))->toBe(['https://web.push.apple.com/mine']);
});
