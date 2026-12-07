# Django on Shipyard

A minimal Django project that deploys on Shipyard with the **Python** runtime.
`/` is a short page; `/db` runs one query through Django's database
connection and answers `{"ok": true, "version": "..."}` (HTTP 500 if the
database can't be reached).

## Files

```
manage.py              Django's command line (Railpack runs `manage.py migrate` with it)
site_app/settings.py   settings: WSGI_APPLICATION, and DATABASES built from the DB_* variables
site_app/urls.py       the / and /db views and their URLs
files.py               uploads kept across deploys: saved in SHIPYARD_FILES_DIR
site_app/wsgi.py       the WSGI `application` gunicorn serves
requirements.txt       every package, pinned (django, gunicorn, pymysql and their dependencies)
.gitignore             keeps __pycache__ and a local .venv out of git
```

## What Shipyard needs

- `requirements.txt` at the root, with `gunicorn` in it.
- `WSGI_APPLICATION` in settings: Railpack runs `python manage.py migrate`,
  then gunicorn with that application on `$PORT`. Migrations run on every start.
- The database: Shipyard sets `DB_HOST`, `DB_PORT`, `DB_DATABASE`,
  `DB_USERNAME`, `DB_PASSWORD`; settings.py reads them. PyMySQL stands in for
  mysqlclient, which would need a C compiler to install.
- `DJANGO_SECRET_KEY`: set your own in the project's Environment on Shipyard
  (settings.py falls back to a local-only value).
- Python version: 3.13 unless you add a `.python-version` file (3.11 to 3.14).

## Files kept across deploys

Shipyard rebuilds the app from git on every deploy, so a file it writes
anywhere in its own folder is gone at the next one. Each project has its
own disk for files that must stay (uploads, generated PDFs): Shipyard
mounts it at the folder in `SHIPYARD_FILES_DIR` (`/data`), 1 GiB by
default, backed up daily. `files.py` saves there, under `uploads/`, and
falls back to `./data` when run locally.

`/files` shows an upload form (with Django's CSRF token) and the files saved so far; `/files/<name>` downloads one. Django checks the form's origin against `APP_URL`, which Shipyard sets.

## Run it locally

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export DB_HOST=127.0.0.1 DB_PORT=3306 DB_DATABASE=app DB_USERNAME=app DB_PASSWORD=secret
python manage.py migrate
python manage.py runserver      # http://127.0.0.1:8000
```

Django needs a MySQL or MariaDB server for `migrate`, so set the `DB_*`
variables to one first.
