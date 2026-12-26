# Streamlit on Shipyard

A small notes app that uses everything a Shipyard project has. Deploy it
with the **Python** runtime, then open the file named beside each feature.

| A project has | On Shipyard | In this example |
|---|---|---|
| An HTTPS address, and a deploy on every push | the project's header | `app.py`, which `streamlit run` serves on `$PORT` |
| A database (MariaDB) | Overview, Open in Adminer | `db.py`; the database line and the Notes section |
| Files kept across deploys | Overview | `files.py`; the Files section |
| Your own variables | Variables | `GREETING`, read in `app.py` |
| A health check | Settings > Health check | `/_stcore/health`, which Streamlit answers itself |
| Logs, kept 14 days | Logs | the `log.info(...)` lines |
| A command, run once | Logs > Run a command | `python tasks.py seed` |
| A command on a schedule | Tasks > Scheduled tasks | `python tasks.py prune` |
| A background worker | Tasks > Background worker | `python worker.py`; the Exports section |
| Redis | Settings > Redis | `cache.py`: the visit counter in the Redis section |

## Try each one

After the first deploy, open the app's address. It is one page, and each
of its sections shows a live answer from one feature.

1. **Database.** Add a note in the Notes section. Overview > Open in
   Adminer shows it in the `notes` table. The app made the table itself
   at its start (`db.migrate()`). The line under the greeting is the
   database check: it shows the server's version, or why it can't be
   reached.
2. **Files.** Upload one in the Files section, press Redeploy, and it is
   still there: `files.py` saves in `SHIPYARD_FILES_DIR`, the only folder
   a deploy keeps.
3. **Variables.** Add `GREETING=Halo!` in Variables, Save, then Restart.
   The top of the page says it.
4. **Health check.** Set Settings > Health check to `/_stcore/health`.
   Streamlit has no routes of your own to add one to, and answers that
   path itself, without running `app.py`. Shipyard asks it before a new
   version takes over, and restarts an app that stops answering it.
5. **Run a command.** Logs > Run a command: `python tasks.py seed` adds
   three notes and prints what it did.
6. **Worker.** Press Export the notes in the Exports section: it stays
   `queued`. Save `python worker.py` in Tasks > Background worker; within
   a minute, Refresh shows the export `done`, and the Files section lists
   its CSV to download. The worker's lines are in Logs.
7. **Scheduled task.** Tasks > Scheduled tasks: `python tasks.py prune`,
   every day at 02:00 (`0 2 * * *`, Jakarta time), removes exports older
   than a week.
8. **Redis.** Settings > Add Redis, then Restart. The Redis section
   counts the page's visits in it (`REDIS_URL`), once per browser session.

Deployments lists every build, with Roll back on the last three. A commit
that doesn't build, or doesn't start, never replaces the version that runs.

## Limits to design for

| | Default |
|---|---|
| CPU | 1 |
| Memory | 1 GiB: an app that takes more is restarted |
| Database | 1 GiB, 20 connections at once |
| Files disk | 1 GiB; `.streamlit/config.toml` takes 10 MB a file |
| Redis | 96 MB; not backed up |
| Requests | 200 a second, then HTTP 429 |
| A command | 90 seconds; a scheduled task 10 minutes |
| Scheduled tasks | 5, at most once a minute |
| Worker | one command per project |

## Files

```
app.py            the page: a script of st. calls, one function per section
db.py             the database: connects with the DB_* variables, creates the tables
files.py          uploads, saved in SHIPYARD_FILES_DIR
cache.py          Redis through REDIS_URL, when the project has one
worker.py         the background worker: writes each queued export
tasks.py          the commands: seed, prune
.streamlit/config.toml  the largest upload: 10 MB
Procfile          how Shipyard starts it: streamlit run app.py on $PORT and 0.0.0.0
requirements.txt  every package, pinned (streamlit, pymysql, redis and what they need)
.gitignore        keeps __pycache__, a local .venv and local uploads out of git
```

## What Shipyard needs

- `requirements.txt` at the root of the repository.
- A one-line `Procfile`, because Railpack can't guess how to start Streamlit:
  `web: streamlit run app.py --server.port $PORT --server.address 0.0.0.0 --server.headless true`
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
streamlit run app.py            # http://127.0.0.1:8501
python worker.py                # in a second terminal
```

It needs a MySQL or MariaDB server: export the `DB_*` variables first, or
the page says the database isn't reachable. Without `REDIS_URL` the visit
counter is off, and uploads go to `./data`.
