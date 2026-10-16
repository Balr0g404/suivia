<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ResetUserPasswordRequest;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Models\User;
use App\Services\AccountSafeguards;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $users = User::query()->orderBy('name')->get()->map(fn (User $user) => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'is_admin' => $user->is_admin,
            'disabled_at' => $user->disabled_at?->toIso8601String(),
            'must_change_password' => $user->must_change_password,
            'created_at' => $user->created_at?->toDateString(),
            'is_self' => $user->is($request->user()),
        ])->all();

        return Inertia::render('admin/users/index', [
            'users' => array_values($users),
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]);
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        $data = $request->validated();

        (new User)->forceFill([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'email_verified_at' => now(),
            'must_change_password' => true,
            'is_admin' => $request->boolean('is_admin'),
        ])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Utilisateur créé.')]);

        return to_route('admin.users.index');
    }

    public function updateRole(Request $request, User $user, AccountSafeguards $safeguards): RedirectResponse
    {
        $request->validate(['is_admin' => ['required', 'boolean']]);
        $safeguards->assertCanChange($request->user(), $user);

        $user->forceFill(['is_admin' => $request->boolean('is_admin')])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Rôle mis à jour.')]);

        return to_route('admin.users.index');
    }

    public function resetPassword(ResetUserPasswordRequest $request, User $user, AccountSafeguards $safeguards): RedirectResponse
    {
        $safeguards->assertCanChange($request->user(), $user);

        $user->forceFill([
            'password' => $request->validated('password'),
            'must_change_password' => true,
        ])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Mot de passe temporaire défini.')]);

        return to_route('admin.users.index');
    }

    public function disable(Request $request, User $user, AccountSafeguards $safeguards): RedirectResponse
    {
        $safeguards->assertCanChange($request->user(), $user);

        $user->forceFill(['disabled_at' => now()])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Compte désactivé.')]);

        return to_route('admin.users.index');
    }

    public function enable(User $user): RedirectResponse
    {
        $user->forceFill(['disabled_at' => null])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Compte réactivé.')]);

        return to_route('admin.users.index');
    }

    public function destroy(Request $request, User $user, AccountSafeguards $safeguards): RedirectResponse
    {
        $safeguards->assertCanChange($request->user(), $user);

        $user->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Compte supprimé.')]);

        return to_route('admin.users.index');
    }
}
