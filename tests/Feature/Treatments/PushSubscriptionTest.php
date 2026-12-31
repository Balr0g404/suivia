<?php

use App\Models\User;
use App\Notifications\PushTestNotification;
use Illuminate\Support\Facades\Notification;
use Minishlink\WebPush\WebPush;

function subscription(array $overrides = []): array
{
    return array_merge([
        'endpoint' => 'https://fcm.googleapis.com/fcm/send/abc123',
        'keys' => ['p256dh' => 'BKey-public', 'auth' => 'authsecret'],
    ], $overrides);
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('stores a subscription for the signed-in person', function () {
    $this->postJson(route('push.subscribe'), subscription())->assertNoContent();

    $stored = $this->user->pushSubscriptions()->sole();

    expect($stored->endpoint)->toBe('https://fcm.googleapis.com/fcm/send/abc123')
        ->and($stored->public_key)->toBe('BKey-public')
        ->and($stored->auth_token)->toBe('authsecret');
});

it('does not duplicate a device that subscribes again', function () {
    $this->postJson(route('push.subscribe'), subscription());
    $this->postJson(route('push.subscribe'), subscription(['keys' => ['p256dh' => 'new', 'auth' => 'new']]));

    expect($this->user->pushSubscriptions()->count())->toBe(1)
        ->and($this->user->pushSubscriptions()->first()->public_key)->toBe('new');
});

it('removes a subscription', function () {
    $this->postJson(route('push.subscribe'), subscription());

    $this->deleteJson(route('push.unsubscribe'), ['endpoint' => subscription()['endpoint']])->assertNoContent();

    expect($this->user->pushSubscriptions()->count())->toBe(0);
});

it('validates the subscription', function (array $payload, string $field) {
    $this->postJson(route('push.subscribe'), $payload)->assertJsonValidationErrors($field);
})->with([
    'plain http endpoint' => [fn () => subscription(['endpoint' => 'http://example.com/x']), 'endpoint'],
    'no endpoint' => [fn () => subscription(['endpoint' => '']), 'endpoint'],
    'no public key' => [fn () => subscription(['keys' => ['auth' => 'x']]), 'keys.p256dh'],
    'no auth secret' => [fn () => subscription(['keys' => ['p256dh' => 'x']]), 'keys.auth'],
    'endpoint too long' => [fn () => subscription(['endpoint' => 'https://example.com/'.str_repeat('a', 1100)]), 'endpoint'],
]);

it('accepts the push services of the browsers', function (string $endpoint) {
    $this->postJson(route('push.subscribe'), subscription(['endpoint' => $endpoint]))->assertNoContent();
})->with([
    'Chrome' => 'https://fcm.googleapis.com/fcm/send/abc',
    'Chrome (alternate host)' => 'https://jmt17.google.com/fcm/send/abc',
    'Firefox' => 'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'Safari' => 'https://web.push.apple.com/abc',
    'Edge' => 'https://wns2-par02p.notify.windows.com/w/?token=abc',
]);

it('refuses to send to anything but a push service', function (string $endpoint) {
    $this->postJson(route('push.subscribe'), subscription(['endpoint' => $endpoint]))
        ->assertJsonValidationErrors('endpoint');

    expect($this->user->pushSubscriptions()->count())->toBe(0);
})->with([
    'internal name' => 'https://postgres.internal/x',
    'loopback' => 'https://127.0.0.1/x',
    'IPv6 loopback' => 'https://[::1]/x',
    'service name as a prefix' => 'https://fcm.googleapis.com.evil.example/x',
    'service name as a suffix without a dot' => 'https://evilnotify.windows.com/x',
    'service name as user info' => 'https://fcm.googleapis.com@evil.example/x',
    'user info on a real service' => 'https://user:pass@fcm.googleapis.com/x',
    'non-ASCII host' => 'https://évil.push.apple.com/x',
    'another port' => 'https://fcm.googleapis.com:8443/x',
    'backslash' => 'https://evil.example\\@fcm.googleapis.com/x',
]);

it('cannot remove another person s subscription', function () {
    $other = User::factory()->create();
    $other->updatePushSubscription('https://fcm.googleapis.com/fcm/send/other', 'k', 'a');

    $this->deleteJson(route('push.unsubscribe'), ['endpoint' => 'https://fcm.googleapis.com/fcm/send/other'])->assertNoContent();

    expect($other->pushSubscriptions()->count())->toBe(1);
});

it('sends a test notification to the person only', function () {
    Notification::fake();

    $this->postJson(route('push.test'))->assertNoContent();

    Notification::assertSentTo($this->user, PushTestNotification::class);
    Notification::assertSentToTimes($this->user, PushTestNotification::class, 1);
});

it('asks guests to sign in', function () {
    auth()->logout();

    $this->postJson(route('push.subscribe'), subscription())->assertUnauthorized();
});

it('shows the notification settings and saves the lock screen option', function () {
    config(['webpush.vapid.public_key' => 'PUBLIC-KEY']);

    $this->get(route('settings.notifications.edit'))
        ->assertInertia(fn ($page) => $page
            ->component('settings/notifications')
            ->where('vapidPublicKey', 'PUBLIC-KEY')
            ->where('hideMedicationNames', false)
            ->where('devices', 0));

    $this->patch(route('settings.notifications.update'), ['hide_medication_names' => true])->assertRedirect();

    expect($this->user->fresh()->hide_medication_names)->toBeTrue();
});

it('explains a test failure caused by invalid VAPID keys', function () {
    config(['webpush.vapid.public_key' => 'abc', 'webpush.vapid.private_key' => 'def']);
    app()->forgetInstance(WebPush::class);

    $user = User::factory()->create();
    $user->updatePushSubscription('https://web.push.apple.com/abc', 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', 'tBHItJI5svbpez7KI4CCXg');

    $this->actingAs($user)->postJson(route('push.test'))
        ->assertStatus(500)
        ->assertJsonPath('message', fn ($m) => str_contains($m, 'VAPID'));
});
