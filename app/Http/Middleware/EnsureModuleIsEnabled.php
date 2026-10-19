<?php

namespace App\Http\Middleware;

use App\Enums\Module;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class EnsureModuleIsEnabled
{
    public function handle(Request $request, Closure $next, string $module): Response
    {
        $user = $request->user();

        if ($user === null || $user->hasModule(Module::from($module))) {
            return $next($request);
        }

        if ($request->expectsJson()) {
            abort(404);
        }

        Inertia::flash('toast', ['type' => 'error', 'message' => __('Ce module est désactivé. Vous pouvez l’activer dans les paramètres.')]);

        return redirect()->route('dashboard');
    }
}
