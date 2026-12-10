# star-compass-calculator
A laravel application to calculate the altitude and azimuth of any star in the sky.

## Run it locally with Docker

```bash
docker compose up -d --build
```

Then open [http://localhost:8088](http://localhost:8088). Set `STAR_COMPASS_PORT` to use a different port:

```bash
STAR_COMPASS_PORT=9000 docker compose up -d --build
```

nginx serves the page and the star catalog, and PHP-FPM runs Laravel. Rebuild with `--build` after changing code or running `php artisan catalog:build`. Stop it with `docker compose down`.

Browsers only share location over HTTPS or on `localhost`. A phone opening your computer's network address will be refused location; type the latitude and longitude instead, or use an HTTPS tunnel.
