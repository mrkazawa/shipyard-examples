"""Flask on Shipyard. Railpack finds `app` in main.py and starts gunicorn (main:app).

Each route shows one thing a Shipyard project has; README.md lists them.
"""

import logging
import os

from flask import Flask, abort, redirect, request, send_file

import cache
import db
import files
import pages

# What the app prints is the Logs tab, kept 14 days; a level colours the line.
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("app")

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = files.MAX_UPLOAD_BYTES  # larger: HTTP 413
db.migrate()  # at every start, before the first request: the tables exist from then on


@app.get("/")
def home():
    # Your own variable: set GREETING in the Variables tab, then Restart.
    greeting = os.environ.get("GREETING", "Hello from Flask.")
    live = {
        "notes": db.count_notes(),
        "files": len(files.saved_files()),
        "queued": db.count_queued(),
        "visits": cache.count_visit(),  # None when the project has no Redis
    }
    return pages.home("Flask on Shipyard", greeting, live)


@app.get("/up")
def up():
    """The health check (Settings > Health check: /up): quick, and no database,
    so a slow query never makes Shipyard restart the app."""
    return "ok"


@app.get("/db")
def database():
    return {"ok": True, "version": db.database_version()}


@app.get("/notes")
def list_notes():
    return pages.notes(db.notes())


@app.post("/notes")
def add_note():
    body = request.form.get("body", "").strip()
    if not body:
        abort(400, "write a note")
    log.info("note %s added", db.add_note(body))
    return redirect("/notes", code=303)


@app.get("/files")
def list_files():
    return pages.files_page()


@app.post("/files")
def upload():
    upload = request.files.get("file")
    if upload is None or not upload.filename:
        abort(400, "choose a file")
    log.info("file %s saved", files.save(upload.filename, upload.read()))
    return redirect("/files", code=303)


@app.get("/files/<name>")
def download(name: str):
    path = files.stored_path(name)
    if path is None:
        log.warning("no file called %r", name)
        abort(404)
    return send_file(path, as_attachment=True)


@app.get("/exports")
def list_exports():
    return pages.exports(db.exports())


@app.post("/exports")
def queue_export():
    """Only queues the work: worker.py does it, so this page answers at once."""
    log.info("export %s queued", db.queue_export())
    return redirect("/exports", code=303)
