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
