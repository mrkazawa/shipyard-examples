# Django on Shipyard

A small notes app that uses everything a Shipyard project has. Deploy it
with the **Python** runtime, then open the file named beside each feature.

| A project has | On Shipyard | In this example |
|---|---|---|
| An HTTPS address, and a deploy on every push | the project's header | `site_app/wsgi.py`: `application`, which gunicorn serves on `$PORT` |
| A database (MariaDB) | Overview, Open in Adminer | `notes/models.py`, `DATABASES` in `site_app/settings.py`; `/notes`, `/db` |
| Files kept across deploys | Overview | `files.py`; `/files` |
| Your own variables | Variables | `GREETING`, read in `notes/views.py`; `DJANGO_SECRET_KEY`, read in `site_app/settings.py` |
| A health check | Settings > Health check | `/up` in `notes/views.py` |
| Logs, kept 14 days | Logs | the `log.info(...)` lines; `LOGGING` in `site_app/settings.py` |
| A command, run once | Logs > Run a command | `python manage.py seed` |
| A command on a schedule | Tasks > Scheduled tasks | `python manage.py prune` |
| A background worker | Tasks > Background worker | `python manage.py work`; `/exports` |
| Redis | Settings > Redis | `CACHES` in `site_app/settings.py`, `notes/visits.py`: the visit counter on `/` |

## Try each one

After the first deploy, open the app's address. Its home page shows a live
answer from each feature.

1. **Database.** Add a note at `/notes`. Overview > Open in Adminer shows
   it in the `notes` table. Django made the table from
   `notes/migrations/`: Shipyard runs `python manage.py migrate` at every
   start, before gunicorn.
2. **Files.** Upload one at `/files`, press Redeploy, and it is still
   there: `files.py` saves in `SHIPYARD_FILES_DIR`, the only folder a
   deploy keeps.
3. **Variables.** Add `GREETING=Halo!` in Variables, Save, then Restart.
   The home page says it. Add `DJANGO_SECRET_KEY` there too, a long
   random value of your own: Django signs its tokens with it.
4. **Health check.** Set Settings > Health check to `/up`. Shipyard asks
   that path before a new version takes over, and restarts an app that
   stops answering it, so it does no slow work.
5. **Run a command.** Logs > Run a command: `python manage.py seed` adds
   three notes and prints what it did.
6. **Worker.** Press Export the notes at `/exports`: it stays `queued`.
   Save `python manage.py work` in Tasks > Background worker; within a
   minute the export is `done` and its CSV is on `/files`. The worker's
   lines are in Logs.
7. **Scheduled task.** Tasks > Scheduled tasks: `python manage.py prune`,
   every day at 02:00 (`0 2 * * *`, Jakarta time), removes exports older
   than a week.
8. **Redis.** Settings > Add Redis, then Restart. The home page counts
   its visits in it (`REDIS_URL`), through Django's cache.

Deployments lists every build, with Roll back on the last three. A commit
that doesn't build, or doesn't start, never replaces the version that runs.

## Limits to design for

| | Default |
|---|---|
| CPU | 1 |
| Memory | 1 GiB: an app that takes more is restarted |
| Database | 1 GiB, 20 connections at once |
| Files disk | 1 GiB; `notes/views.py` takes 10 MiB a file |
| Redis | 96 MB; not backed up |
| Requests | 200 a second, then HTTP 429 |
| A command | 90 seconds; a scheduled task 10 minutes |
| Scheduled tasks | 5, at most once a minute |
| Worker | one command per project |

## Files

```
manage.py                   Django's command line: migrate, seed, prune, work
site_app/settings.py        settings: DATABASES from the DB_* variables, CACHES from REDIS_URL, LOGGING, CSRF
site_app/urls.py            sends every address to notes/urls.py
site_app/wsgi.py            the WSGI `application` gunicorn serves
notes/models.py             the tables: Note (`notes`) and Export (`exports`)
notes/migrations/           creates the tables; `python manage.py makemigrations` after changing a model
notes/urls.py               the addresses
notes/views.py              the pages' code
notes/forms.py              the note form and its checks
notes/visits.py             the visit counter, in Redis when the project has one
notes/templates/notes/      the HTML of each page; home.html holds the heading
notes/management/commands/  the commands: seed.py, prune.py, and work.py, the background worker
files.py                    uploads, saved in SHIPYARD_FILES_DIR
requirements.txt            every package, pinned (django, gunicorn, pymysql, redis and what they need)
.gitignore                  keeps __pycache__, a local .venv and local uploads out of git
```

## What Shipyard needs

- `requirements.txt` at the root of the repository, with `gunicorn` in it.
- `manage.py` at the root and `WSGI_APPLICATION` in settings: Railpack
  then runs `python manage.py migrate` and starts gunicorn with that
  application on `$PORT`, at every start. Commit your migrations.
- PyMySQL stands in for mysqlclient (`site_app/settings.py`), which would
  need a C compiler to install.
- Forms carry Django's CSRF token (`{% csrf_token %}`). Django checks a
  form's origin against `APP_URL` (`CSRF_TRUSTED_ORIGINS`).
- `DJANGO_SECRET_KEY`: set your own in Variables; settings.py falls back
  to a local-only value.
- Python version: 3.13 unless you add a `.python-version` file (3.11 to 3.14).

Shipyard sets these, and the app only reads them:

| Variable | Holds |
|---|---|
| `PORT` | the port to listen on |
| `APP_URL` | the app's own address |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DATABASE_URL` | the project's database |
| `SHIPYARD_FILES_DIR` | the folder kept across deploys (`/data`) |
| `REDIS_URL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | the project's Redis, once added |

## Run it locally

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export DB_HOST=127.0.0.1 DB_PORT=3306 DB_DATABASE=app DB_USERNAME=app DB_PASSWORD=secret
python manage.py migrate
python manage.py runserver      # http://127.0.0.1:8000
python manage.py work           # in a second terminal
```

It needs a MySQL or MariaDB server: set the `DB_*` variables to one first.
Without `REDIS_URL` the visit counter is off, and uploads go to `./data`.
`DEBUG` is off, as on Shipyard: an error shows in the terminal, not in the page.
