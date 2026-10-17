<?php

function actAsProduction(): void
{
    app()->detectEnvironment(fn () => 'production');
}

function cspNonce(string $csp): string
{
    preg_match("/script-src 'self' 'nonce-([^']+)'/", $csp, $matches);

    return $matches[1] ?? '';
}

it('adds hardening headers in production', function () {
    actAsProduction();

    $response = $this->get(route('login'));

    $response->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
        ->assertHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
});

it('serves a strict content security policy in production', function () {
    actAsProduction();

    $csp = $this->get(route('login'))->headers->get('Content-Security-Policy');
    $nonce = cspNonce($csp);

    expect($nonce)->not->toBe('')
        ->and($csp)->toBe(
            "default-src 'self'; script-src 'self' 'nonce-{$nonce}' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; "
            ."img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self'; object-src 'none'; "
            ."base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
        )
        ->and(explode(';', $csp)[1])->not->toContain("'unsafe-eval'")->not->toContain("'unsafe-inline'");
});

it('puts the response nonce on the inline appearance script', function () {
    actAsProduction();

    $response = $this->get(route('login'));
    $nonce = cspNonce($response->headers->get('Content-Security-Policy'));

    expect($response->getContent())->toContain('<script nonce="'.$nonce.'">');
});

it('uses a fresh nonce for every response', function () {
    actAsProduction();

    $first = cspNonce($this->get(route('login'))->headers->get('Content-Security-Policy'));
    $second = cspNonce($this->get(route('login'))->headers->get('Content-Security-Policy'));

    expect($first)->not->toBe('')->and($second)->not->toBe('')->and($first)->not->toBe($second);
});

it('leaves the content security policy off outside production', function () {
    $this->get(route('login'))
        ->assertOk()
        ->assertHeaderMissing('Content-Security-Policy');
});
