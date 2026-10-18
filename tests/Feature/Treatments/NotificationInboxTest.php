<?php

use App\Models\Treatment;
use App\Models\TreatmentDose;
use App\Models\TreatmentTime;
use App\Models\User;
use App\Notifications\DoseReminderNotification;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Carbon::setTestNow(Carbon::parse('2026-10-20 21:05', 'Europe/Paris'));
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

afterEach(fn () => Carbon::setTestNow());

function reminderFor(User $user, string $name = 'Bilastine', ?string $dose = '20 mg'): DoseReminderNotification
{
    $treatment = Treatment::factory()->for($user)->create(['name' => $name, 'dose' => $dose]);
    $time = TreatmentTime::factory()->for($treatment)->create(['time' => '21:00']);
    $planned = TreatmentDose::factory()->for($treatment)->for($time, 'treatmentTime')
        ->dueAt(Carbon::parse('2026-10-20 21:00', 'Europe/Paris'))->create();

    return new DoseReminderNotification($planned);
}

it('shows a reminder in the shared notifications with the unread count', function () {
    $this->user->notify(reminderFor($this->user));

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('notifications.unreadCount', 1)
            ->where('notifications.items.0.kind', 'dose_reminder')
            ->where('notifications.items.0.title', 'Rappel de prise')
            ->where('notifications.items.0.message', 'Bilastine 20 mg (21:00)')
            ->where('notifications.items.0.url', route('treatments.show', '2026-10-20'))
            ->where('notifications.items.0.readAt', null));
});

it('writes the message without a dose when there is none', function () {
    $this->user->notify(reminderFor($this->user, 'Probiotique', null));

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('notifications.items.0.message', 'Probiotique (21:00)'));
});

it('marks a notification as read and goes to its page', function () {
    $this->user->notify(reminderFor($this->user));
    $notification = $this->user->notifications()->sole();

    $this->post(route('notifications.read', $notification->id))
        ->assertRedirect(route('treatments.show', '2026-10-20'));

    expect($notification->fresh()->read_at)->not->toBeNull();
});

it('marks everything as read', function () {
    $this->user->notify(reminderFor($this->user));
    $this->user->notify(reminderFor($this->user, 'Autre'));

    $this->post(route('notifications.read-all'))->assertRedirect();

    expect($this->user->unreadNotifications()->count())->toBe(0);
});

it('keeps only the ten latest notifications in the shared props', function () {
    foreach (range(1, 12) as $i) {
        $this->user->notify(reminderFor($this->user, "T$i"));
    }

    $this->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('notifications.unreadCount', 12)->has('notifications.items', 10));
});

it('does not let one user read another one s notification', function () {
    $other = User::factory()->create();
    $other->notify(reminderFor($other, 'Secret'));

    $this->post(route('notifications.read', $other->notifications()->sole()->id))->assertNotFound();

    expect($other->unreadNotifications()->count())->toBe(1);
});

it('shares no notifications with guests', function () {
    auth()->logout();

    $this->get(route('login'))->assertInertia(fn (Assert $page) => $page->where('notifications', null));
});
