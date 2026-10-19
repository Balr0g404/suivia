<?php

use App\Models\FoodPreference;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('shows every food group and column', function () {
    $this->get(route('bilan.show'))->assertInertia(fn ($page) => $page
        ->component('bilan/index')
        ->has('groups', 13)
        ->has('kinds', 4));
});

it('saves, updates and clears cells', function () {
    $this->put(route('bilan.update'), ['cells' => ['viandes' => ['gouts' => ' poulet ', 'peurs' => 'porc']]])->assertRedirect();

    expect(FoodPreference::query()->where('food_group', 'viandes')->where('kind', 'gouts')->value('content'))->toBe('poulet');

    $this->put(route('bilan.update'), ['cells' => ['viandes' => ['gouts' => 'dinde', 'peurs' => '']]]);

    expect(FoodPreference::query()->count())->toBe(1)
        ->and(FoodPreference::query()->sole()->content)->toBe('dinde');

    $this->get(route('bilan.show'))->assertInertia(fn ($page) => $page->where('cells.viandes.gouts', 'dinde'));
});

it('rejects unknown groups and columns', function () {
    $this->put(route('bilan.update'), ['cells' => ['nope' => ['gouts' => 'x']]])->assertSessionHasErrors('cells.nope');
    $this->put(route('bilan.update'), ['cells' => ['viandes' => ['nope' => 'x']]])->assertSessionHasErrors('cells.viandes.nope');
});

it('keeps each user’s answers private', function () {
    FoodPreference::query()->withoutGlobalScopes()->forceCreate([
        'user_id' => User::factory()->create()->id, 'food_group' => 'fruits', 'kind' => 'gouts', 'content' => 'secret',
    ]);

    $this->get(route('bilan.show'))->assertInertia(fn ($page) => $page->where('cells', []));
});

it('is hidden when the module is off', function () {
    $this->user->forceFill(['enabled_modules' => ['journal']])->save();

    $this->get(route('bilan.show'))->assertRedirect(route('dashboard'));
});

it('refuses to save while the module is off', function () {
    $this->user->forceFill(['enabled_modules' => ['journal']])->save();

    $this->put(route('bilan.update'), ['cells' => ['viandes' => ['gouts' => 'poulet']]])->assertRedirect(route('dashboard'));

    expect(FoodPreference::query()->count())->toBe(0);
});

it('rejects overlong or malformed cells', function () {
    $this->put(route('bilan.update'), ['cells' => ['viandes' => ['gouts' => str_repeat('a', 2001)]]])
        ->assertSessionHasErrors('cells.viandes.gouts');
    $this->put(route('bilan.update'), ['cells' => ['viandes' => 'poulet']])
        ->assertSessionHasErrors('cells.viandes');
});

it('exports the answers as a PDF report', function () {
    $this->put(route('bilan.update'), ['cells' => ['viandes' => ['gouts' => 'poulet', 'peurs' => 'porc cru']]]);

    $response = $this->get(route('bilan.export'));

    $response->assertOk()->assertHeader('Content-Type', 'application/pdf');
    expect($response->getContent())->toStartWith('%PDF');
    expect($response->headers->get('Content-Disposition'))->toContain('bilan-alimentaire-');
});

it('exports an empty report and refuses it when the module is off', function () {
    $this->get(route('bilan.export'))->assertOk();

    $this->user->forceFill(['enabled_modules' => ['journal']])->save();

    $this->get(route('bilan.export'))->assertRedirect(route('dashboard'));
});
