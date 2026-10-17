<?php

use App\Contracts\ProductSource;
use App\Models\User;
use App\Services\OpenFoodFacts\NullProductSource;
use App\Services\OpenFoodFacts\OffProductMapper;
use Illuminate\Support\Facades\Http;

function offSample(array $nutriments = []): array
{
    return [
        'code' => '3017620422003',
        'product_name' => 'Pâte à tartiner',
        'brands' => 'Ferrero,Nutella',
        'nutriments' => array_merge([
            'energy_100g' => 2252,
            'energy-kcal_100g' => 539,
            'proteins_100g' => 6.3,
            'carbohydrates_100g' => 57.5,
            'sugars_100g' => 56.3,
            'fat_100g' => 30.9,
            'saturated-fat_100g' => 10.6,
            'fiber_100g' => 0,
            'salt_100g' => 0.107,
        ], $nutriments),
    ];
}

it('maps an Open Food Facts product to the food fields', function () {
    expect((new OffProductMapper)->toFood(offSample()))->toBe([
        'name' => 'Pâte à tartiner',
        'brand' => 'Ferrero',
        'barcode' => '3017620422003',
        'source' => 'off',
        'kcal_per_100g' => 539.0,
        'protein_per_100g' => 6.3,
        'carbs_per_100g' => 57.5,
        'sugars_per_100g' => 56.3,
        'fat_per_100g' => 30.9,
        'saturated_fat_per_100g' => 10.6,
        'fiber_per_100g' => 0.0,
        'salt_per_100g' => 0.11,
    ]);
});

it('converts kilojoules only when kilocalories are missing', function () {
    $product = offSample();
    unset($product['nutriments']['energy-kcal_100g']);

    expect((new OffProductMapper)->toFood($product)['kcal_per_100g'])->toBe(538.0);
});

it('leaves out nutrients the product does not give', function () {
    $product = offSample();
    unset($product['nutriments']['salt_100g'], $product['nutriments']['fiber_100g']);
    $product['nutriments']['sugars_100g'] = 'n/a';

    $food = (new OffProductMapper)->toFood($product);

    expect($food['salt_per_100g'])->toBeNull()->and($food['fiber_per_100g'])->toBeNull()->and($food['sugars_per_100g'])->toBeNull();
});

it('falls back on the generic name and a missing brand', function () {
    $food = (new OffProductMapper)->toFood(['code' => '96385074', 'generic_name' => 'Yaourt', 'nutriments' => ['energy-kcal_100g' => 60]]);

    expect($food['name'])->toBe('Yaourt')->and($food['brand'])->toBeNull();
});

it('uses a source that never reaches the network by default', function () {
    Http::fake();

    expect(app(ProductSource::class))->toBeInstanceOf(NullProductSource::class)
        ->and(app(ProductSource::class)->findByBarcode('3017620422003'))->toBeNull();

    Http::assertNothingSent();
});

it('does not call any external service when looking a barcode up', function () {
    Http::fake();
    $this->actingAs(User::factory()->create());

    $this->getJson(route('foods.barcode', '3017620422003'))->assertOk()->assertJson(['food' => null, 'suggestion' => null]);

    Http::assertNothingSent();
});
