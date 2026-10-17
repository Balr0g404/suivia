#!/bin/sh
set -eu
: "${APP_KEY:?APP_KEY doit être renseignée}"
: "${APP_URL:?APP_URL doit être renseignée}"
: "${DB_PASSWORD:?DB_PASSWORD doit être renseigné}"
[ "${APP_ENV:-}" = production ] || { echo 'APP_ENV doit être production' >&2; exit 1; }
[ "${APP_DEBUG:-false}" = false ] || { echo 'APP_DEBUG doit être false' >&2; exit 1; }
php artisan config:cache
php artisan migrate --force --no-interaction
php artisan route:cache
php artisan view:cache
exec frankenphp run --config /etc/caddy/Caddyfile --adapter caddyfile
