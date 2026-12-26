"""Gradio on Shipyard: the demo is mounted on a FastAPI app at /ui. Railpack
sees FastAPI in main.py and starts it as `uvicorn main:app`.

Each route shows one thing a Shipyard project has; README.md lists them.
The routes are plain `def`, not `async def`: the database driver (pymysql)
blocks, and FastAPI runs a plain function in its thread pool, so a slow
query holds up one thread and not every other request.
"""

import logging
import os
from contextlib import asynccontextmanager
from typing import Annotated

import gradio as gr
from anyio import to_thread
from fastapi import FastAPI, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, PlainTextResponse, RedirectResponse

import cache
import db
import files
import pages

# A thread serves one request and holds one database connection meanwhile.
# The project may hold 20 at once: this leaves room for the worker and Adminer.
REQUEST_THREADS = 10
LATEST = 5  # notes the demo lists
DEMO_LINK = "<li>The Gradio demo: <a href='/ui'>/ui</a></li>"

# What the app prints is the Logs tab, kept 14 days; a level colours the line.
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("app")


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Runs at every start, before the first request: the tables exist from then on."""
    to_thread.current_default_thread_limiter().total_tokens = REQUEST_THREADS
    db.migrate()
    yield


api = FastAPI(lifespan=lifespan)


@api.get("/", response_class=HTMLResponse)
def home():
    # Your own variable: set GREETING in the Variables tab, then Restart.
    greeting = os.environ.get("GREETING", "Hello from Gradio.")
    live = {
        "notes": db.count_notes(),
        "files": len(files.saved_files()),
        "queued": db.count_queued(),
        "visits": cache.count_visit(),  # None when the project has no Redis
    }
    return pages.home("Gradio on Shipyard", greeting, live, more=DEMO_LINK)


@api.get("/up", response_class=PlainTextResponse)
def up():
    """The health check (Settings > Health check: /up): quick, and no database,
    so a slow query never makes Shipyard restart the app."""
    return "ok"


@api.get("/db")
def database():
    return {"ok": True, "version": db.database_version()}


@api.get("/notes", response_class=HTMLResponse)
def list_notes():
    return pages.notes(db.notes())


@api.post("/notes")
def add_note(body: Annotated[str, Form()] = ""):  # a form field: python-multipart comes with gradio
    body = body.strip()
    if not body:
        raise HTTPException(400, "write a note")
    log.info("note %s added", db.add_note(body))
    return RedirectResponse("/notes", status_code=303)


@api.get("/files", response_class=HTMLResponse)
def list_files():
    return pages.files_page()


@api.post("/files")
def upload(file: UploadFile):
    data = file.file.read(files.MAX_UPLOAD_BYTES + 1)
    if len(data) > files.MAX_UPLOAD_BYTES:
        raise HTTPException(413, "the file is larger than 10 MiB")
    log.info("file %s saved", files.save(file.filename or "", data))
    return RedirectResponse("/files", status_code=303)


@api.get("/files/{name}")
def download(name: str):
    path = files.stored_path(name)
    if path is None:
        log.warning("no file called %r", name)
        raise HTTPException(404)
    return FileResponse(path, filename=name)


@api.get("/exports", response_class=HTMLResponse)
def list_exports():
    return pages.exports(db.exports())


@api.post("/exports")
def queue_export():
    """Only queues the work: worker.py does it, so this page answers at once."""
    log.info("export %s queued", db.queue_export())
    return RedirectResponse("/exports", status_code=303)


def latest_notes() -> str:
    return "\n".join(body for _, body, _ in db.notes(limit=LATEST))


def save_note(text: str) -> tuple[str, str]:
    """Saves what was typed; empties the box and lists the latest notes."""
    body = text.strip()
    if not body:
        raise gr.Error("Write a note first.", print_exception=False)  # the visitor sees it; no traceback in Logs
    log.info("note %s added", db.add_note(body))
    return "", latest_notes()


def export_notes() -> str:
    export_id = db.queue_export()
    log.info("export %s queued", export_id)
    return f"Export {export_id} is queued: worker.py writes it, and [/exports](/exports) links the file."


# The demo uses the same database and worker as the pages above.
with gr.Blocks(title="Notes") as demo:
    gr.Markdown("# Notes\n[Back to the app](/)")
    note = gr.Textbox(label="A note (Enter saves it)", max_length=db.NOTE_LIMIT)
    latest = gr.Textbox(label="Latest notes", lines=LATEST, interactive=False)
    export = gr.Button("Export the notes")
    queued = gr.Markdown()
    note.submit(save_note, note, [note, latest])
    export.click(export_notes, None, queued)
    demo.load(latest_notes, None, latest)

app = gr.mount_gradio_app(api, demo, path="/ui")
