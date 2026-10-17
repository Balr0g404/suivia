<?php

namespace App\Http\Middleware;

use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;

class TrustConfiguredProxies extends TrustProxies
{
    /**
     * Only the configured proxies are trusted, and only for scheme, client IP
     * and port: the forwarded host cannot redirect generated URLs.
     *
     * @return array<int, string>
     */
    protected function proxies()
    {
        return config('production.trusted_proxies', []);
    }

    protected function headers()
    {
        return Request::HEADER_X_FORWARDED_FOR
            | Request::HEADER_X_FORWARDED_PORT
            | Request::HEADER_X_FORWARDED_PROTO;
    }
}
