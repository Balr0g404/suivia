<?php

namespace App\Http\Controllers;

use App\Http\Requests\SavePushSubscriptionRequest;
use App\Notifications\PushTestNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Notifications\Events\NotificationSent;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\MessageSentReport;
use Throwable;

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

    /**
     * Sends the test and says why it failed: a misconfigured server answers a bare 500 otherwise.
     */
    public function test(Request $request): Response|JsonResponse
    {
        $failures = [];

        Event::listen(NotificationSent::class, function (NotificationSent $event) use (&$failures): void {
            foreach ((array) $event->response as $report) {
                if ($report instanceof MessageSentReport && ! $report->isSuccess()) {
                    $failures[] = $report->getReason();
                }
            }
        });

        try {
            $request->user()->notify(new PushTestNotification);
        } catch (Throwable $exception) {
            report($exception);

            return response()->json([
                'message' => __('Les clés VAPID du serveur sont invalides ou absentes (:reason).', ['reason' => $exception->getMessage()]),
            ], 500);
        }

        if ($failures !== []) {
            Log::warning('Push test failed', ['reasons' => $failures]);

            return response()->json([
                'message' => __('Le service de notifications a refusé l’envoi : :reason', ['reason' => $failures[0]]),
            ], 502);
        }

        return response()->noContent();
    }
}
