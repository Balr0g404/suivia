<?php

use App\Enums\Module;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('enables every module by default', function () {
    expect($this->user->enabledModules())->toBe(Module::values());
});

it('shares the enabled modules with the pages', function () {
    $this->user->forceFill(['enabled_modules' => ['journal', 'weight']])->save();

    $this->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->where('modules', ['journal', 'weight']));
});

it('saves the modules a user picks', function () {
    $this->put(route('settings.modules.update'), ['modules' => ['transit', 'emotions']])
        ->assertRedirect();

    expect($this->user->fresh()->enabledModules())->toBe(['emotions', 'transit']);
});

it('allows turning every module off', function () {
    $this->put(route('settings.modules.update'), ['modules' => []])->assertRedirect();

    expect($this->user->fresh()->enabledModules())->toBe([]);
});

it('rejects unknown modules', function () {
    $this->put(route('settings.modules.update'), ['modules' => ['nope']])
        ->assertSessionHasErrors('modules.0');
});

it('redirects away from the pages of a disabled module', function () {
    $this->user->forceFill(['enabled_modules' => ['journal']])->save();

    $this->get(route('transit.show'))->assertRedirect(route('dashboard'));
    $this->get(route('weight.index'))->assertRedirect(route('dashboard'));
    $this->get(route('treatments.show'))->assertRedirect(route('dashboard'));
    $this->get(route('journal.show'))->assertOk();
});

it('lets the dashboard render with every module off', function () {
    $this->user->forceFill(['enabled_modules' => []])->save();

    $this->get(route('dashboard'))->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('budget', null)
            ->where('transit', null)
            ->where('treatments', null)
            ->where('weight', null));
});

it('redirects away from the journal pages when the module is off', function () {
    $this->user->forceFill(['enabled_modules' => ['weight']])->save();

    $this->get(route('journal.show'))->assertRedirect(route('dashboard'));
    $this->get(route('budget.index'))->assertRedirect(route('dashboard'));
    $this->get(route('stats.index'))->assertRedirect(route('dashboard'));
});

it('blocks writes to a disabled module and answers JSON with a 404', function () {
    $this->user->forceFill(['enabled_modules' => ['journal']])->save();

    $this->post(route('transit.events.store'), [])->assertRedirect(route('dashboard'));
    $this->postJson(route('transit.events.store'), [])->assertNotFound();
});

it('selects the users who have a module on', function () {
    $default = User::factory()->create(['enabled_modules' => null]);
    $on = User::factory()->create(['enabled_modules' => ['treatments', 'weight']]);
    User::factory()->create(['enabled_modules' => ['weight']]);
    User::factory()->create(['enabled_modules' => []]);

    expect(User::query()->withModule(Module::Treatments)->pluck('id')->all())
        ->toContain($default->id, $on->id)
        ->toHaveCount(User::query()->whereNull('enabled_modules')->count() + 1);
});
