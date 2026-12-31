<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PasswordConfirmationTest extends TestCase
{
    use RefreshDatabase;

    public function test_confirm_password_screen_can_be_rendered()
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get(route('password.confirm'));

        $response->assertOk();

        $response->assertInertia(fn (Assert $page) => $page
            ->component('auth/confirm-password'),
        );
    }

    public function test_password_confirmation_requires_authentication()
    {
        $response = $this->get(route('password.confirm'));

        $response->assertRedirect(route('login'));
    }

    public function test_other_requests_do_not_use_up_the_confirmation_attempts()
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        for ($i = 0; $i < 7; $i++) {
            $this->getJson(route('foods.search', ['q' => 'pomme']))->assertOk();
        }

        $this->post(route('password.confirm.store'), ['password' => 'password'])
            ->assertSessionHasNoErrors()
            ->assertRedirect();
    }

    public function test_password_confirmation_attempts_are_limited()
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        for ($i = 0; $i < 6; $i++) {
            $this->post(route('password.confirm.store'), ['password' => 'wrong'])->assertRedirect();
        }

        $this->post(route('password.confirm.store'), ['password' => 'wrong'])->assertTooManyRequests();
    }
}
