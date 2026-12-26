# Laravel on Shipyard

A small notes app that uses everything a Shipyard project has. Deploy it
with the **Laravel (PHP)** runtime, then open the file named beside each
feature. The rest is the skeleton from
`composer create-project laravel/laravel:^11`.

| A project has | On Shipyard | In this example |
|---|---|---|
| An HTTPS address, and a deploy on every push | the project's header | `routes/web.php`, which FrankenPHP serves on `$PORT` |
| A database (MariaDB) | Overview, Open in Adminer | `database/migrations/`, `app/Models/`; `/notes`, `/db` |
| Files kept across deploys | Overview | `FileController`, the `uploads` disk; `/files` |
| Your own variables | Variables | `GREETING`, read in `config/app.php` |
| A health check | Settings > Health check | `/up`, Laravel's own (`bootstrap/app.php`) |
| Logs, kept 14 days | Logs | the `Log::info(...)` lines |
| A command, run once | Logs > Run a command | `php artisan db:seed --force` |
| A command on a schedule | Tasks > Scheduled tasks | `php artisan schedule:run`; `routes/console.php` |
| A background worker | Tasks > Background worker | `php artisan queue:work --tries=3`; `/exports` |
| Redis | Settings > Redis | `HomeController`: the visit counter on `/` |

## Try each one

After the first deploy, open the app's address. Its home page shows a live
answer from each feature.

1. **Database.** Add a note at `/notes`. Overview > Open in Adminer shows
   it in the `notes` table. Railpack made the table at the app's start: it
   runs `php artisan migrate --force` every time.
2. **Files.** Upload one at `/files`, press Redeploy, and it is still
   there: `Storage::` saves under `storage/app`, the only folder a deploy
   keeps.
3. **Variables.** Add `GREETING=Halo!` in Variables, Save, then
   **Redeploy**. The home page says it. Laravel caches its configuration
   when the app is built, so a Restart alone brings no new variable.
4. **Health check.** Set Settings > Health check to `/up`. Shipyard asks
   that path before a new version takes over, and restarts an app that
   stops answering it, so it does no slow work.
5. **Run a command.** Logs > Run a command: `php artisan db:seed --force`
   adds three notes and prints what it did (`DatabaseSeeder`).
6. **Worker.** Press Export the notes at `/exports`: it stays `queued`.
   Save `php artisan queue:work --tries=3` in Tasks > Background worker;
   within a minute the export is `done` and its CSV is on `/files`
   (`App\Jobs\ExportNotes`). The worker's lines are in Logs.
7. **Scheduled task.** Tasks > Scheduled tasks: add one task,
   `php artisan schedule:run`, every minute (`* * * * *`). Laravel keeps
   its own timetable in `routes/console.php`, and that one task starts
   whatever is due: here `exports:prune`, every day at 02:00 Jakarta time,
   which removes exports older than a week. A new entry in
   `routes/console.php` needs no new task on Shipyard.
8. **Redis.** Settings > Add Redis, then Redeploy. The home page counts
   its visits in it (`REDIS_URL`). To move Laravel's cache, queue and
   sessions there too, add `CACHE_STORE=redis`, `QUEUE_CONNECTION=redis`
   and `SESSION_DRIVER=redis` in Variables. Until then they use the
   database.

Deployments lists every build, with Roll back on the last three. A commit
that doesn't build, or doesn't start, never replaces the version that runs.

## Limits to design for

| | Default |
|---|---|
| CPU | 1 |
| Memory | 1 GiB: an app that takes more is restarted |
| Database | 1 GiB, 20 connections at once |
| Files disk | 1 GiB; `FileController` takes 10 MiB a file |
| Redis | 96 MB; not backed up |
| Requests | 200 a second, then HTTP 429 |
| A command | 90 seconds; a scheduled task 10 minutes |
| Scheduled tasks | 5, at most once a minute |
| Worker | one command per project |

## Files

Only the files this example changed or Shipyard cares about.

```
routes/web.php                        the routes
routes/console.php                    the timetable `schedule:run` follows
app/Http/Controllers/                 one controller per page: Home, Note, File, Export
app/Models/Note.php, Export.php       the `notes` and `exports` tables, as Eloquent models
app/Jobs/ExportNotes.php              the queued job the background worker runs
app/Console/Commands/PruneExports.php the `exports:prune` command
database/migrations/                  the tables `migrate` creates at every start
database/seeders/DatabaseSeeder.php   the sample notes `db:seed` adds
resources/views/                      the pages, in Blade (it escapes everything shown)
config/app.php                        `greeting`: the GREETING variable
config/filesystems.php                the `uploads` disk, inside storage/app
config/database.php                   reads DB_CONNECTION, DB_HOST, ... and REDIS_URL
composer.json                         PHP and Laravel versions ("php": "^8.2" picks the PHP version)
composer.lock                         the exact version of every PHP package; required for Laravel 11
artisan                               Laravel's command line (Railpack runs `artisan migrate` with it)
package.json, vite.config.js          the front-end build (npm run build -> public/build)
.env.example                          local settings; on Shipyard the environment comes from the portal
```

## What Shipyard needs

- `artisan` and `composer.json` at the root, and `composer.lock` committed
  (Laravel 11 doesn't install without it).
- Laravel 10 or newer, PHP 8.2 or newer (`require.php` in composer.json;
  Laravel 10 needs `"php": "^8.2"` written in).
- Nothing in `.env`: Shipyard sets `APP_KEY`, `APP_ENV`, `APP_DEBUG`,
  `LOG_CHANNEL`, `DB_CONNECTION` and the `DB_*` variables, which Laravel
  reads by itself. Keep `.env` out of git (`.gitignore` already does).
  Everything else comes from the defaults in `config/*.php`: queue, cache
  and sessions in the database.
- On every start Railpack runs `php artisan migrate --force`, then serves
  the app with FrankenPHP: a broken migration stops the app from starting.

Shipyard sets these, and the app only reads them:

| Variable | Holds |
|---|---|
| `PORT` | the port FrankenPHP listens on |
| `APP_URL` | the app's own address |
| `APP_KEY`, `APP_ENV`, `APP_DEBUG`, `LOG_CHANNEL` | Laravel's own: the key, `production`, `false`, `stderr` |
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DATABASE_URL` | the project's database |
| `SHIPYARD_FILES_DIR` | the folder kept across deploys (`/app/storage/app`) |
| `REDIS_URL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | the project's Redis, once added |

### Files kept across deploys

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
- `Storage::disk('uploads')`: this example's own disk
  (`storage/app/private/uploads`), which `/files` and the exports share.

## Run it locally

```bash
composer install
cp .env.example .env && php artisan key:generate
# set DB_CONNECTION=mysql and the DB_* lines in .env to a MySQL/MariaDB server
php artisan migrate
php artisan serve                   # http://127.0.0.1:8000
php artisan queue:work --tries=3    # in a second terminal
php artisan schedule:work           # in a third: runs the timetable every minute
```

Without `REDIS_URL` the visit counter is off. `php artisan test` runs the
tests in `tests/` on an in-memory SQLite database.
