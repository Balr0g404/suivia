<?php

namespace App\Http\Middleware;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
            ],
            'modules' => fn () => $request->user()?->enabledModules() ?? [],
            'notifications' => fn () => $this->notifications($request),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * @return array{unreadCount: int, items: list<array<string, mixed>>}|null
     */
    private function notifications(Request $request): ?array
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return null;
        }

        return [
            'unreadCount' => $user->unreadNotifications()->count(),
            'items' => array_values($user->notifications()->latest()->limit(10)->get()->map(
                fn (DatabaseNotification $notification): array => [
                    'id' => $notification->id,
                    'kind' => data_get($notification->data, 'kind'),
                    'title' => data_get($notification->data, 'title', 'Notification'),
                    'message' => data_get($notification->data, 'message'),
                    'url' => data_get($notification->data, 'url'),
                    'readAt' => $notification->read_at?->toDateTimeString(),
                    'createdAt' => $notification->created_at?->toIso8601String(),
                ],
            )->all()),
        ];
    }
}
