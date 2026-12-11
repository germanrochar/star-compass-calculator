#!/bin/sh
set -e

if [ -z "$APP_KEY" ]; then
    APP_KEY="$(php artisan key:generate --show --no-interaction)"
    export APP_KEY
fi

php artisan optimize --no-interaction

exec docker-php-entrypoint "$@"
