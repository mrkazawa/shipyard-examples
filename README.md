# Plotly Dash on Shipyard

A minimal Dash dashboard (one line chart) that deploys on Shipyard with the
**Python** runtime. `/` is the dashboard; `/db` runs one query on your
project's database and answers `{"ok": true, "version": "..."}` (HTTP 500 if
the database can't be reached).

## Files

```
app.py            the dashboard; `server = app.server` is the Flask app gunicorn runs, and /db is a route on it
files.py          uploads kept across deploys: saved in SHIPYARD_FILES_DIR
db.py             connects with the DB_* variables Shipyard injects; runs SELECT VERSION()
Procfile          how Shipyard starts it: gunicorn app:server on $PORT
requirements.txt  every package, pinned (dash, pandas, gunicorn, pymysql and their dependencies)
.gitignore        keeps __pycache__ and a local .venv out of git
```

## What Shipyard needs

- `requirements.txt` at the root, with `gunicorn` in it.
- A one-line `Procfile`, because Railpack can't guess how to start Dash:
  `web: gunicorn app:server --bind 0.0.0.0:$PORT`
- The database: Shipyard sets `DB_HOST`, `DB_PORT`, `DB_DATABASE`,
  `DB_USERNAME`, `DB_PASSWORD` (and `DATABASE_URL`). `db.py` reads them.
- Python version: 3.13 unless you add a `.python-version` file (3.11 to 3.14).

## Files kept across deploys

Shipyard rebuilds the app from git on every deploy, so a file it writes
anywhere in its own folder is gone at the next one. Each project has its
own disk for files that must stay (uploads, generated PDFs): Shipyard
mounts it at the folder in `SHIPYARD_FILES_DIR` (`/data`), 1 GiB by
default, backed up daily. `files.py` saves there, under `uploads/`, and
falls back to `./data` when run locally.

`/files` (a Flask route on `app.server`) shows an upload form and the files saved so far; `/files/<name>` downloads one.

## Run it locally

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
PORT=8050 gunicorn app:server --bind 0.0.0.0:8050   # http://127.0.0.1:8050
```

`/db` needs a MySQL or MariaDB server: export the `DB_*` variables first.
