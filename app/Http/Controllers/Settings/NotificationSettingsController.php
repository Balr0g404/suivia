<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationSettingsController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('settings/notifications', [
            'vapidPublicKey' => config('webpush.vapid.public_key'),
            'hideMedicationNames' => (bool) $user->hide_medication_names,
            'devices' => $user->pushSubscriptions()->count(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate(['hide_medication_names' => ['required', 'boolean']]);

        $request->user()->forceFill(['hide_medication_names' => $data['hide_medication_names']])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Réglage enregistré.')]);

        return back();
    }
}
