<?php

use App\Models\Food;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

it('finds one of my foods by barcode', function () {
    $food = Food::factory()->for($this->user)->create(['name' => 'Pâte à tartiner', 'brand' => 'Ferrero', 'barcode' => '3017620422003']);

    $this->getJson(route('foods.barcode', '3017620422003'))
        ->assertOk()
        ->assertJsonPath('food.id', $food->id)
        ->assertJsonPath('food.brand', 'Ferrero')
        ->assertJsonPath('food.barcode', '3017620422003');
});

it('answers null for an unknown barcode', function () {
    $this->getJson(route('foods.barcode', '3017620422003'))->assertOk()->assertJson(['food' => null]);
});

it('never reveals another user\'s food', function () {
    Food::factory()->for(User::factory())->create(['barcode' => '3017620422003']);

    $this->getJson(route('foods.barcode', '3017620422003'))->assertOk()->assertJson(['food' => null]);
});

it('requires authentication', function () {
    auth()->logout();

    $this->getJson(route('foods.barcode', '3017620422003'))->assertUnauthorized();
});
