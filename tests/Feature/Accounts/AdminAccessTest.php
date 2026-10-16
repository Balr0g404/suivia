<?php

use App\Models\User;

dataset('admin routes', [
    'index' => ['get', 'admin.users.index', false],
    'store' => ['post', 'admin.users.store', false],
    'role' => ['patch', 'admin.users.role', true],
    'password' => ['post', 'admin.users.password', true],
    'disable' => ['post', 'admin.users.disable', true],
    'enable' => ['post', 'admin.users.enable', true],
    'destroy' => ['delete', 'admin.users.destroy', true],
]);

it('forbids non-administrators on every admin route', function (string $method, string $name, bool $needsUser) {
    $member = User::factory()->create();
    $target = User::factory()->create();
    $url = $needsUser ? route($name, $target) : route($name);

    $this->actingAs($member)->{$method}($url, [])->assertForbidden();

    expect(User::query()->whereKey($target->id)->exists())->toBeTrue()
        ->and($target->fresh()->is_admin)->toBeFalse();
})->with('admin routes');

it('redirects guests to the login page on every admin route', function (string $method, string $name, bool $needsUser) {
    $target = User::factory()->create();
    $url = $needsUser ? route($name, $target) : route($name);

    $this->{$method}($url, [])->assertRedirect(route('login'));
})->with('admin routes');
