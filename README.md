# FastAPI on Shipyard

A minimal FastAPI app that deploys on Shipyard with the **Python** runtime.
`/` is a short page; `/db` runs one query on your project's database and
answers `{"ok": true, "version": "..."}` (HTTP 500 if the database can't be reached).

## Files

```
main.py           the app: `app = FastAPI()` with the / and /db routes
files.py          uploads kept across deploys: saved in SHIPYARD_FILES_DIR
db.py             connects with the DB_* variables Shipyard injects; runs SELECT VERSION()
requirements.txt  every package, pinned (fastapi, uvicorn, pymysql and their dependencies)
.gitignore        keeps __pycache__ and a local .venv out of git
```

## What Shipyard needs

- `requirements.txt` at the root of the repository.
- `main.py` with an `app` object, and `uvicorn` in requirements.txt:
  Railpack then starts the app with uvicorn (`main:app`) on `$PORT`.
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

`/files` shows an upload form and the files saved so far; `/files/<name>` downloads one. A form upload (`UploadFile`) needs `python-multipart` in `requirements.txt`.

## Run it locally

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload       # http://127.0.0.1:8000
```

`/db` needs a MySQL or MariaDB server: export the `DB_*` variables first.
