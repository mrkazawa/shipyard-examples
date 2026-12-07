# Laravel on Shipyard

The stock Laravel 11 skeleton, with two routes, that deploys on Shipyard with
the **Laravel (PHP)** runtime. `/` is a short page; `/db` runs one query on
the default database connection and answers `{"ok": true, "version": "..."}`
(HTTP 500 if the database can't be reached); `/files` keeps uploads across
deploys.

## Files

Only the files this example changed or Shipyard cares about; the rest is the
skeleton from `composer create-project laravel/laravel:^11`.

```
routes/web.php                     the /, /db and /files routes
resources/views/welcome.blade.php  the / page
app/Http/Controllers/FileController.php  /files: uploads saved with Storage::, kept across deploys
resources/views/files.blade.php    the /files page: the upload form and the saved files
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

## Files kept across deploys

Shipyard rebuilds the app from git on every deploy, so a file the app
writes into `resources/`, `public/` or anywhere else in its folder is gone
at the next one. Each project has its own disk for files that must stay
(uploads, generated PDFs), 1 GiB by default and backed up daily, and
Shipyard mounts it at **`storage/app`**. Laravel's own disks already live
there, so the usual code needs no change:

- `Storage::put(...)`, `$request->file('file')->store('uploads')`, or
  `storage_path('app/private/...')`: the `local` disk (`storage/app/private`).
- `Storage::disk('public')->put(...)`: the `public` disk
  (`storage/app/public`), served at `/storage/...`; Shipyard's start script
  runs `php artisan storage:link` for you.

`/files` (`FileController`) shows an upload form and the files saved so far,
with `storeAs` and `Storage::download`. `SHIPYARD_FILES_DIR` holds the
folder's path (`/app/storage/app`), if code outside Laravel needs it.

## Run it locally

```bash
composer install
cp .env.example .env && php artisan key:generate
# set DB_CONNECTION=mysql and the DB_* lines in .env to a MySQL/MariaDB server
php artisan migrate
php artisan serve               # http://127.0.0.1:8000
```
