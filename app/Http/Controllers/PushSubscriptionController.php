<?php

namespace App\Http\Controllers;

use App\Http\Requests\SavePushSubscriptionRequest;
use App\Notifications\PushTestNotification;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class PushSubscriptionController extends Controller
{
    public function store(SavePushSubscriptionRequest $request): Response
    {
        $request->user()->updatePushSubscription(
            $request->validated('endpoint'),
            $request->validated('keys.p256dh'),
            $request->validated('keys.auth'),
        );

        return response()->noContent();
    }

    public function destroy(Request $request): Response
    {
        $endpoint = $request->validate(['endpoint' => ['required', 'string', 'max:1024']])['endpoint'];

        $request->user()->deletePushSubscription($endpoint);

        return response()->noContent();
    }

    public function test(Request $request): Response
    {
        $request->user()->notify(new PushTestNotification);

        return response()->noContent();
    }
}
