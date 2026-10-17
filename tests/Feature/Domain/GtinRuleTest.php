<?php

use App\Rules\Gtin;
use Illuminate\Support\Facades\Validator;

it('validates GS1 check digits', function (string $code, bool $valid) {
    expect(Validator::make(['c' => $code], ['c' => [new Gtin]])->passes())->toBe($valid);
})->with([
    'EAN-13 valid' => ['3017620422003', true],
    'EAN-13 wrong check digit' => ['3017620422004', false],
    'EAN-8 valid' => ['96385074', true],
    'EAN-8 wrong check digit' => ['96385075', false],
    'UPC-A valid' => ['036000291452', true],
    'too short' => ['1234', false],
    'letters' => ['30176204220A3', false],
    'spaces' => ['3017 6204 2200 3', false],
]);
