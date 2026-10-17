<?php

use Illuminate\Support\Facades\Route;

beforeEach(function () {
    Route::get('/_probe/url', fn () => response()->json([
        'secure' => request()->isSecure(),
        'url' => url('/x'),
    ]));
});

it('honours forwarded proto from a configured proxy', function () {
    config()->set('production.trusted_proxies', ['192.0.2.10']);

    $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.10'])
        ->withHeaders(['X-Forwarded-Proto' => 'https', 'X-Forwarded-Host' => 'evil.example'])
        ->getJson('/_probe/url')
        ->assertJson(['secure' => true]);
});

it('ignores forwarded headers from an unknown source', function () {
    config()->set('production.trusted_proxies', ['192.0.2.10']);

    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.20'])
        ->withHeaders(['X-Forwarded-Proto' => 'https'])
        ->getJson('/_probe/url')
        ->assertJson(['secure' => false]);
});

it('does not let a trusted proxy hijack the host', function () {
    config()->set('production.trusted_proxies', ['192.0.2.10']);

    $url = $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.10'])
        ->withHeaders(['X-Forwarded-Proto' => 'https', 'X-Forwarded-Host' => 'evil.example'])
        ->getJson('/_probe/url')
        ->json('url');

    expect($url)->not->toContain('evil.example');
});

it('trusts nobody by default', function () {
    expect(config('production.trusted_proxies'))->toBe([]);
});
