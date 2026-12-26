"""Plotly Dash on Shipyard. The Procfile starts gunicorn with app:server,
the Flask server Dash runs on, so plain Flask routes live beside the dashboard.

The dashboard at / and each route show one thing a Shipyard project has;
README.md lists them.
"""

import logging
import os

import plotly.graph_objects as go
from dash import Dash, dcc, html
from flask import abort, has_request_context, redirect, request, send_file

import cache
import db
import files
import pages

TITLE = "Plotly Dash on Shipyard"
LAYOUT_PATH = "/_dash-layout"  # what the browser asks for at every page load
PAGE_STYLE = {"font": "16px/1.5 system-ui, sans-serif", "maxWidth": "40rem", "margin": "2rem auto", "padding": "0 1rem"}

# What the app prints is the Logs tab, kept 14 days; a level colours the line.
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("app")

app = Dash(__name__, title=TITLE)
server = app.server
server.config["MAX_CONTENT_LENGTH"] = files.MAX_UPLOAD_BYTES  # larger: HTTP 413
db.migrate()  # at every start, before the first request: the tables exist from then on


def notes_per_day() -> go.Figure:
    """The chart: a dashboard reads the project's own data, here the notes table."""
    days = db.rows("SELECT DATE(created_at), COUNT(*) FROM notes GROUP BY DATE(created_at) ORDER BY 1")
    figure = go.Figure(go.Bar(x=[day.isoformat() for day, _ in days], y=[count for _, count in days]))
    figure.update_layout(title="Notes per day", xaxis_type="category", yaxis_rangemode="tozero")
    return figure


def count_visit() -> int | None:
    """Dash also calls the layout when it starts, to validate it: only a
    browser loading the page is a visit."""
    if has_request_context() and request.path == LAYOUT_PATH:
        return cache.count_visit()
    return None


def live_lines() -> html.Ul:
    """What the project has, each line a live answer from it."""
    visits = count_visit()
    redis = f"opened {visits} times" if visits is not None else "not added (Settings > Redis, then Restart)"
    return html.Ul(
        [
            html.Li(["Database: ", html.A(f"{db.count_notes()} notes", href="/notes"), " (", html.A("/db", href="/db"), " checks it)"]),
            html.Li(["Files kept across deploys: ", html.A(f"{len(files.saved_files())} files", href="/files")]),
            html.Li(["Background worker: ", html.A(f"{db.count_queued()} exports waiting", href="/exports")]),
            html.Li(f"Redis: {redis}"),
            html.Li(["Health check: ", html.A("/up", href="/up")]),
        ]
    )


def layout() -> html.Div:
    """A function, not a value: Dash calls it at every page load, so the
    dashboard always shows what is in the database now."""
    # Your own variable: set GREETING in the Variables tab, then Restart.
    greeting = os.environ.get("GREETING", "Hello from Plotly Dash.")
    return html.Div(
        [html.H1(TITLE), html.P(greeting), live_lines(), dcc.Graph(figure=notes_per_day())],
        style=PAGE_STYLE,
    )


app.layout = layout


@server.get("/up")
def up():
    """The health check (Settings > Health check: /up): quick, and no database,
    so a slow query never makes Shipyard restart the app."""
    return "ok"


@server.get("/db")
def database():
    return {"ok": True, "version": db.database_version()}


@server.get("/notes")
def list_notes():
    return pages.notes(db.notes())


@server.post("/notes")
def add_note():
    body = request.form.get("body", "").strip()
    if not body:
        abort(400, "write a note")
    log.info("note %s added", db.add_note(body))
    return redirect("/notes", code=303)


@server.get("/files")
def list_files():
    return pages.files_page()


@server.post("/files")
def upload():
    upload = request.files.get("file")
    if upload is None or not upload.filename:
        abort(400, "choose a file")
    log.info("file %s saved", files.save(upload.filename, upload.read()))
    return redirect("/files", code=303)


# <path:name>, not <name>: Dash answers every address no route takes with the
# dashboard, so a name with a slash in it must reach this route to get its 404.
@server.get("/files/<path:name>")
def download(name: str):
    path = files.stored_path(name)
    if path is None:
        log.warning("no file called %r", name)
        abort(404)
    return send_file(path, as_attachment=True)


@server.get("/exports")
def list_exports():
    return pages.exports(db.exports())


@server.post("/exports")
def queue_export():
    """Only queues the work: worker.py does it, so this page answers at once."""
    log.info("export %s queued", db.queue_export())
    return redirect("/exports", code=303)
