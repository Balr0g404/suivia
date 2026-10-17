<?php

use App\Models\Food;
use App\Models\User;

it('searches foods by name, brand and barcode among my foods only', function () {
    $user = User::factory()->create();
    $this->actingAs($user);
    Food::factory()->for($user)->create(['name' => 'Pâte à tartiner', 'brand' => 'Ferrero', 'barcode' => '3017620422003']);
    Food::factory()->for($user)->create(['name' => 'Riz', 'brand' => null]);
    Food::factory()->for(User::factory())->create(['name' => 'Ferrero secret', 'brand' => 'Ferrero']);

    foreach (['tartiner', 'ferrero', '3017620422003'] as $q) {
        $names = collect($this->getJson(route('foods.search', ['q' => $q]))->assertOk()->json())->pluck('name')->all();
        expect($names)->toBe(['Pâte à tartiner']);
    }
});
