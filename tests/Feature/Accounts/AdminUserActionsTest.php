<?php

use App\Models\CalorieBudget;
use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\TransitEvent;
use App\Models\TransitIntervention;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

const NEW_TEMP_PASSWORD = 'Another-Temp-Pass-77!';

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->actingAs($this->admin);
});

it('promotes a member to administrator', function () {
    $member = User::factory()->create();

    $this->patch(route('admin.users.role', $member), ['is_admin' => 1])
        ->assertRedirect(route('admin.users.index'));

    expect($member->fresh()->is_admin)->toBeTrue();
});

it('demotes another administrator while one active administrator remains', function () {
    $other = User::factory()->admin()->create();

    $this->patch(route('admin.users.role', $other), ['is_admin' => 0])
        ->assertRedirect(route('admin.users.index'));

    expect($other->fresh()->is_admin)->toBeFalse();
});

it('refuses to change its own role', function () {
    $this->patch(route('admin.users.role', $this->admin), ['is_admin' => 0])
        ->assertSessionHasErrors('user');

    expect($this->admin->fresh()->is_admin)->toBeTrue();
});

it('requires a boolean role value', function () {
    $member = User::factory()->create();

    $this->patch(route('admin.users.role', $member), [])->assertSessionHasErrors('is_admin');
});

it('sets a new temporary password and forces a change', function () {
    $member = User::factory()->create();

    $this->post(route('admin.users.password', $member), ['password' => NEW_TEMP_PASSWORD])
        ->assertRedirect(route('admin.users.index'));

    $fresh = $member->fresh();
    expect(Hash::check(NEW_TEMP_PASSWORD, $fresh->password))->toBeTrue()
        ->and($fresh->must_change_password)->toBeTrue();
});

it('refuses a weak temporary password', function () {
    $member = User::factory()->create();

    $this->post(route('admin.users.password', $member), ['password' => 'abc'])
        ->assertSessionHasErrors('password');

    expect($member->fresh()->must_change_password)->toBeFalse();
});

it('refuses to reset its own password from the admin page', function () {
    $this->post(route('admin.users.password', $this->admin), ['password' => NEW_TEMP_PASSWORD])
        ->assertSessionHasErrors('user');

    expect($this->admin->fresh()->must_change_password)->toBeFalse();
});

it('disables and re-enables a user', function () {
    $member = User::factory()->create();

    $this->post(route('admin.users.disable', $member))->assertRedirect(route('admin.users.index'));
    expect($member->fresh()->isDisabled())->toBeTrue();

    $this->post(route('admin.users.enable', $member))->assertRedirect(route('admin.users.index'));
    expect($member->fresh()->isDisabled())->toBeFalse();
});

it('refuses to disable itself', function () {
    $this->post(route('admin.users.disable', $this->admin))->assertSessionHasErrors('user');

    expect($this->admin->fresh()->isDisabled())->toBeFalse();
});

it('deletes a user together with all of their data', function () {
    $member = User::factory()->create();
    $food = Food::factory()->for($member)->create();
    FoodEntry::factory()->for($member)->create(['food_id' => $food->id]);
    CalorieBudget::factory()->for($member)->create();
    TransitEvent::factory()->for($member)->create();
    TransitIntervention::factory()->for($member)->create();

    $this->delete(route('admin.users.destroy', $member))->assertRedirect(route('admin.users.index'));

    expect(User::query()->whereKey($member->id)->exists())->toBeFalse()
        ->and(Food::query()->withoutGlobalScopes()->count())->toBe(0)
        ->and(FoodEntry::query()->withoutGlobalScopes()->count())->toBe(0)
        ->and(CalorieBudget::query()->withoutGlobalScopes()->count())->toBe(0)
        ->and(TransitEvent::query()->withoutGlobalScopes()->count())->toBe(0)
        ->and(TransitIntervention::query()->withoutGlobalScopes()->count())->toBe(0);
});

it('refuses to delete itself', function () {
    $this->delete(route('admin.users.destroy', $this->admin))->assertSessionHasErrors('user');

    expect(User::query()->whereKey($this->admin->id)->exists())->toBeTrue();
});

it('does not let an administrator read or change another users entries', function () {
    $member = User::factory()->create();
    $entry = FoodEntry::factory()->for($member)->create(['date' => '2026-03-05', 'name' => 'Secret']);

    $this->put(route('entries.update', $entry), [
        'date' => '2026-03-05', 'name' => 'Changed', 'quantity_g' => 100, 'kcal_per_100g' => 100,
    ])->assertNotFound();
    $this->delete(route('entries.destroy', $entry))->assertNotFound();

    $this->get(route('journal.show', '2026-03-05'))
        ->assertInertia(fn ($page) => $page->has('groups', 0));

    expect($entry->fresh()->name)->toBe('Secret');
});

it('protects the last active administrator from profile deletion', function () {
    $this->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertSessionHasErrors('password');

    expect(User::query()->whereKey($this->admin->id)->exists())->toBeTrue();
});

it('lets an administrator delete their profile when another active one exists', function () {
    User::factory()->admin()->create();

    $this->delete(route('profile.destroy'), ['password' => 'password'])->assertRedirect('/');

    expect(User::query()->whereKey($this->admin->id)->exists())->toBeFalse();
});
