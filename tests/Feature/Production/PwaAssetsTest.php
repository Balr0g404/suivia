<?php

it('ships a manifest that makes the app installable on the treatments page', function () {
    $manifest = json_decode(file_get_contents(public_path('manifest.webmanifest')), true, flags: JSON_THROW_ON_ERROR);

    expect($manifest['name'])->toBe('MyDiet')
        ->and($manifest['display'])->toBe('standalone')
        ->and($manifest['start_url'])->toBe('/traitements')
        ->and(collect($manifest['icons'])->pluck('sizes')->all())->toContain('192x192', '512x512');

    foreach ($manifest['icons'] as $icon) {
        expect(public_path(ltrim($icon['src'], '/')))->toBeFile()
            ->and(filesize(public_path(ltrim($icon['src'], '/'))))->toBeLessThan(100_000);
    }
});

it('ships a service worker that only handles notifications', function () {
    $worker = file_get_contents(public_path('sw.js'));

    expect($worker)->toContain("addEventListener('push'")
        ->and($worker)->toContain("addEventListener('notificationclick'")
        ->and($worker)->toContain('clients.claim()')
        ->and($worker)->not->toContain('fetch')
        ->and($worker)->not->toContain('caches');
});

it('links the manifest from every page', function () {
    $this->get('/')->assertOk()->assertSee('rel="manifest"', false)->assertSee('name="theme-color"', false);
});
