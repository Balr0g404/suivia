<?php

namespace App\Http\Controllers;

use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController extends Controller
{
    /**
     * Liveness for the proxy and Docker: 200 only when the database answers,
     * a bare 503 otherwise so no connection detail ever leaves the app.
     */
    public function __invoke(): Response
    {
        try {
            DB::select('select 1');
        } catch (Throwable) {
            return response('', 503);
        }

        return response('ok');
    }
}
