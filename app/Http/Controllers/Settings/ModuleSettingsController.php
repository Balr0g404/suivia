<?php

namespace App\Http\Controllers\Settings;

use App\Enums\Module;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ModuleSettingsController extends Controller
{
    public function edit(): Response
    {
        return Inertia::render('settings/modules', [
            'available' => array_map(fn (Module $module) => [
                'value' => $module->value,
                'label' => $module->label(),
                'description' => $module->description(),
            ], Module::cases()),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'modules' => ['present', 'array'],
            'modules.*' => ['string', Rule::enum(Module::class)],
        ]);

        $request->user()->forceFill([
            'enabled_modules' => array_values(array_unique($data['modules'])),
        ])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Modules enregistrés.')]);

        return back();
    }
}
