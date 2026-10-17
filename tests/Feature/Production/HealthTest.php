<?php

it('reports healthy when the database answers', function () {
    $this->get('/up')->assertOk();
});

it('reports 503 without leaking details when the database is down', function () {
    app()->detectEnvironment(fn () => 'production');
    config()->set('app.debug', false);
    config()->set('database.connections.unreachable', [
        ...config('database.connections.pgsql'),
        'host' => 'db.secret.internal',
        'password' => 'hunter2-secret',
    ]);
    $default = config('database.default');
    config()->set('database.default', 'unreachable');

    try {
        $response = $this->get('/up');
    } finally {
        config()->set('database.default', $default);
    }

    $response->assertStatus(503);
    expect($response->getContent())
        ->not->toContain('db.secret.internal')
        ->not->toContain('hunter2-secret')
        ->not->toContain('SQLSTATE');
});

it('stays reachable while the application is in maintenance mode', function () {
    $this->artisan('down')->assertSuccessful();

    try {
        $this->get('/up')->assertOk();
    } finally {
        $this->artisan('up');
    }
});
