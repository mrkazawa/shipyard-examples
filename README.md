# Gradio on Shipyard

A small notes app that uses everything a Shipyard project has. Deploy it
with the **Python** runtime, then open the file named beside each feature.
Its pages are FastAPI routes; the Gradio demo is mounted beside them at
`/ui` and uses the same database and worker.

| A project has | On Shipyard | In this example |
|---|---|---|
| An HTTPS address, and a deploy on every push | the project's header | `main.py`: `app`, which uvicorn serves on `$PORT` |
| A database (MariaDB) | Overview, Open in Adminer | `db.py`; `/notes`, `/db`, the demo at `/ui` |
| Files kept across deploys | Overview | `files.py`; `/files` |
| Your own variables | Variables | `GREETING`, read in `main.py` |
| A health check | Settings > Health check | `/up` in `main.py` |
| Logs, kept 14 days | Logs | the `log.info(...)` lines |
| A command, run once | Logs > Run a command | `python tasks.py seed` |
| A command on a schedule | Tasks > Scheduled tasks | `python tasks.py prune` |
| A background worker | Tasks > Background worker | `python worker.py`; `/exports` |
| Redis | Settings > Redis | `cache.py`: the visit counter on `/` |

## Try each one

After the first deploy, open the app's address. Its home page shows a live
answer from each feature.

1. **Database.** Add a note at `/notes`, or in the demo at `/ui`.
   Overview > Open in Adminer shows it in the `notes` table. The app made
   the table itself at its start (`db.migrate()`).
2. **Files.** Upload one at `/files`, press Redeploy, and it is still
   there: `files.py` saves in `SHIPYARD_FILES_DIR`, the only folder a
   deploy keeps.
3. **Variables.** Add `GREETING=Halo!` in Variables, Save, then Restart.
   The home page says it.
4. **Health check.** Set Settings > Health check to `/up`. Shipyard asks
   that path before a new version takes over, and restarts an app that
   stops answering it, so it does no slow work.
5. **Run a command.** Logs > Run a command: `python tasks.py seed` adds
   three notes and prints what it did.
6. **Worker.** Press Export the notes at `/exports` (or in the demo):
   it stays `queued`.
   Save `python worker.py` in Tasks > Background worker; within a minute
   the export is `done` and its CSV is on `/files`. The worker's lines
   are in Logs.
7. **Scheduled task.** Tasks > Scheduled tasks: `python tasks.py prune`,
   every day at 02:00 (`0 2 * * *`, Jakarta time), removes exports older
   than a week.
8. **Redis.** Settings > Add Redis, then Restart. The home page counts
   its visits in it (`REDIS_URL`).

Deployments lists every build, with Roll back on the last three. A commit
that doesn't build, or doesn't start, never replaces the version that runs.

## Limits to design for

| | Default |
|---|---|
| CPU | 1 |
| Memory | 1 GiB: an app that takes more is restarted |
| Database | 1 GiB, 20 connections at once |
| Files disk | 1 GiB; `files.py` takes 10 MiB a file |
| Redis | 96 MB; not backed up |
| Requests | 200 a second, then HTTP 429 |
| A command | 90 seconds; a scheduled task 10 minutes |
| Scheduled tasks | 5, at most once a minute |
| Worker | one command per project |

## Files

```
main.py           the routes, and the Gradio demo mounted on them at /ui
db.py             the database: connects with the DB_* variables, creates the tables
files.py          uploads, saved in SHIPYARD_FILES_DIR
cache.py          Redis through REDIS_URL, when the project has one
worker.py         the background worker: writes each queued export
tasks.py          the commands: seed, prune
pages.py          the HTML of each page
requirements.txt  every package, pinned (gradio, fastapi, uvicorn, pymysql, redis and what they need)
.gitignore        keeps __pycache__, a local .venv and local uploads out of git
```

## What Shipyard needs

- `requirements.txt` at the root, with `fastapi` and `uvicorn` in it.
- `main.py` with an `app` object: Railpack sees FastAPI and starts
  `uvicorn main:app` on `$PORT`, so no Procfile is needed. (Shipyard's
  platform page also describes a plain `app.py` that launches Gradio itself
  on `0.0.0.0` and `$PORT`; this layout is the one Shipyard's tests deploy.)
- A Gradio function that writes a file writes it under `files.UPLOADS`:
  only that folder is kept across deploys.
- Routes that use the database as plain `def`, not `async def`: the
  driver blocks, and FastAPI runs a plain function in its thread pool.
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
uvicorn main:app --reload       # http://127.0.0.1:8000, the demo at /ui
python worker.py                # in a second terminal
```

It needs a MySQL or MariaDB server: export the `DB_*` variables first.
Without `REDIS_URL` the visit counter is off, and uploads go to `./data`.
