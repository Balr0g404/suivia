# syntax=docker/dockerfile:1

# Source of Node/npm for the build stage only.
FROM node:24-bookworm-slim AS node

# Build: PHP + Composer + Node, because Wayfinder needs Artisan during the Vite build.
FROM dunglas/frankenphp:1-php8.4-bookworm AS build
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && apt-get update \
    && apt-get install -y --no-install-recommends unzip \
    && rm -rf /var/lib/apt/lists/* \
    && install-php-extensions pdo_pgsql intl zip opcache
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer check-platform-reqs --no-dev
COPY artisan ./
COPY app app
COPY bootstrap bootstrap
COPY config config
COPY database database
COPY lang lang
COPY routes routes
COPY public public
RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction
COPY package.json package-lock.json vite.config.ts tsconfig.json components.json ./
COPY resources resources
RUN npm ci && npm run build \
    && rm -rf node_modules

# Backup: pg_dump loop on its own image, script embedded (no bind from the repo).
FROM postgres:18-bookworm AS backup
COPY --chmod=0755 docker/backup.sh /usr/local/bin/backup.sh
RUN mkdir /backups && chown postgres:postgres /backups && chmod 0700 /backups
ENV TZ=Europe/Paris
USER postgres
ENTRYPOINT ["/usr/local/bin/backup.sh"]
CMD ["loop"]

# Runtime: no Node, no Composer, no dev files.
FROM dunglas/frankenphp:1-php8.4-bookworm AS app
RUN apt-get update \
    && apt-get install -y --no-install-recommends libcap2-bin \
    && rm -rf /var/lib/apt/lists/* \
    && install-php-extensions pdo_pgsql intl zip opcache \
    && setcap -r /usr/local/bin/frankenphp \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && groupadd --gid 10001 app \
    && useradd --uid 10001 --gid 10001 --no-create-home --shell /usr/sbin/nologin app
COPY docker/php.ini "$PHP_INI_DIR/conf.d/zz-app.ini"
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY docker/entrypoint.sh /usr/local/bin/entrypoint
WORKDIR /app
COPY --from=build /app/artisan /app/composer.json /app/composer.lock ./
COPY --from=build /app/app app
COPY --from=build /app/bootstrap bootstrap
COPY --from=build /app/config config
COPY --from=build /app/database database
COPY --from=build /app/lang lang
COPY --from=build /app/routes routes
COPY --from=build /app/resources/views resources/views
COPY --from=build /app/public public
COPY --from=build /app/vendor vendor
RUN mkdir -p storage/app storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R app:app storage bootstrap/cache /data /config \
    && chmod +x /usr/local/bin/entrypoint
ENV APP_ENV=production APP_DEBUG=false
USER app
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/entrypoint"]
