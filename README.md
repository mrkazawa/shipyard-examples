# Laravel on Shipyard

The stock Laravel 11 skeleton, with two routes, that deploys on Shipyard with
the **Laravel (PHP)** runtime. `/` is a short page; `/db` runs one query on
the default database connection and answers `{"ok": true, "version": "..."}`
(HTTP 500 if the database can't be reached).

## Files

Only the files this example changed or Shipyard cares about; the rest is the
skeleton from `composer create-project laravel/laravel:^11`.

```
routes/web.php                     the / and /db routes
resources/views/welcome.blade.php  the / page
composer.json                      PHP and Laravel versions ("php": "^8.2" picks the PHP version)
composer.lock                      the exact version of every PHP package; required for Laravel 11
artisan                            Laravel's command line (Railpack runs `artisan migrate` with it)
database/migrations/               the tables `migrate` creates on every start
config/database.php                reads DB_CONNECTION, DB_HOST, DB_DATABASE, ... (unchanged)
package.json, vite.config.js       the front-end build (npm run build -> public/build)
.env.example                       local settings; on Shipyard the environment comes from the portal
```

## What Shipyard needs

- `artisan` and `composer.json` at the root, and `composer.lock` committed
  (Laravel 11 doesn't install without it).
- Laravel 10 or newer, PHP 8.2 or newer (`require.php` in composer.json;
  Laravel 10 needs `"php": "^8.2"` written in).
- Nothing in `.env`: Shipyard sets `APP_KEY`, `APP_ENV`, `APP_DEBUG`,
  `LOG_CHANNEL`, `DB_CONNECTION` and the `DB_*` variables, which Laravel
  reads by itself. Keep `.env` out of git (`.gitignore` already does).
- On every start Railpack runs `php artisan migrate --force`, then serves
  the app with FrankenPHP: a broken migration stops the app from starting.

## Run it locally

```bash
composer install
cp .env.example .env && php artisan key:generate
# set DB_CONNECTION=mysql and the DB_* lines in .env to a MySQL/MariaDB server
php artisan migrate
php artisan serve               # http://127.0.0.1:8000
```
