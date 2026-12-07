# Gradio on Shipyard

A minimal Gradio demo (it reverses a sentence) that deploys on Shipyard with
the **Python** runtime. The demo is mounted on a small FastAPI app: `/` is a
short page, `/ui` is the Gradio demo, and `/db` runs one query on your
project's database and answers `{"ok": true, "version": "..."}` (HTTP 500 if
the database can't be reached).

## Files

```
main.py           FastAPI app with / and /db; the Gradio demo is mounted on it at /ui
files.py          uploads kept across deploys: saved in SHIPYARD_FILES_DIR
db.py             connects with the DB_* variables Shipyard injects; runs SELECT VERSION()
requirements.txt  every package, pinned (gradio, fastapi, uvicorn, pymysql and their dependencies)
.gitignore        keeps __pycache__ and a local .venv out of git
```

## What Shipyard needs

- `requirements.txt` at the root, with `fastapi` and `uvicorn` in it.
- `main.py` with an `app` object: Railpack sees FastAPI and starts
  `uvicorn main:app` on `$PORT`, so no Procfile is needed. (Shipyard's
  platform page also describes a plain `app.py` that launches Gradio itself
  on `0.0.0.0` and `$PORT`; this layout is the one Shipyard's tests deploy.)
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

`/files` (a FastAPI route beside the demo) shows an upload form and the files saved so far; `/files/<name>` downloads one. A Gradio function that writes a file should write it under `files.UPLOADS` too.

## Run it locally

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python main.py                  # http://127.0.0.1:8080, the demo at /ui
```

`/db` needs a MySQL or MariaDB server: export the `DB_*` variables first.
