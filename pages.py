"""The example's pages, as plain HTML. Everything shown is escaped."""

from html import escape

import files

STYLE = (
    "body{font:16px/1.5 system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem}"
    "nav a{margin-right:1rem}td,th{text-align:left;padding:.2rem 1rem .2rem 0}"
)
NAV = "<nav><a href='/'>Home</a><a href='/notes'>Notes</a><a href='/files'>Files</a><a href='/exports'>Exports</a></nav>"


def layout(title: str, body: str) -> str:
    return (
        f"<!doctype html><html lang='en'><meta charset='utf-8'><title>{escape(title)}</title>"
        f"<meta name='viewport' content='width=device-width,initial-scale=1'><style>{STYLE}</style>"
        f"{NAV}<h1>{escape(title)}</h1>{body}</html>"
    )


def home(title: str, greeting: str, live: dict[str, int | None], more: str = "") -> str:
    """What the project has, each line a live answer from it: `live` holds
    notes, files, queued and visits (None without Redis). `more` is one
    more list item of the framework's own, as HTML."""
    visits = live["visits"]
    redis = f"opened {visits} times" if visits is not None else "not added (Settings > Redis, then Restart)"
    return layout(
        title,
        f"<p>{escape(greeting)}</p><ul>"
        f"<li>Database: <a href='/notes'>{live['notes']} notes</a> (<a href='/db'>/db</a> checks it)</li>"
        f"<li>Files kept across deploys: <a href='/files'>{live['files']} files</a></li>"
        f"<li>Background worker: <a href='/exports'>{live['queued']} exports waiting</a></li>"
        f"<li>Redis: {redis}</li>"
        f"<li>Health check: <a href='/up'>/up</a></li>{more}</ul>",
    )


def notes(saved: list[tuple], form_fields: str = "") -> str:
    """`form_fields` carries a framework's CSRF token, if it needs one."""
    items = "".join(f"<li>{escape(body)} <small>{written:%Y-%m-%d %H:%M}</small></li>" for _, body, written in saved)
    return layout(
        "Notes",
        f"<form method='post' action='/notes'>{form_fields}"
        "<input name='body' maxlength='280' required placeholder='A note'> <button>Add</button></form>"
        f"<ul>{items or '<li>No notes yet.</li>'}</ul>",
    )


def files_page(form_fields: str = "") -> str:
    items = "".join(
        f"<li><a href='/files/{escape(name)}'>{escape(name)}</a> ({size} bytes)</li>" for name, size in files.saved_files()
    )
    return layout(
        "Files",
        f"<p>Saved in <code>{escape(str(files.UPLOADS))}</code>, on the project's own disk.</p>"
        "<form method='post' action='/files' enctype='multipart/form-data'>"
        f"{form_fields}<input type='file' name='file' required> <button>Upload</button></form>"
        f"<ul>{items or '<li>No files yet.</li>'}</ul>",
    )


def export_row(export_id: int, status: str, file: str | None) -> str:
    link = f"<a href='/files/{escape(file)}'>{escape(file)}</a>" if file else ""
    return f"<tr><td>{export_id}</td><td>{escape(status)}</td><td>{link}</td></tr>"


def exports(made: list[tuple], form_fields: str = "") -> str:
    table = "".join(export_row(export_id, status, file) for export_id, status, file, _ in made)
    return layout(
        "Exports",
        "<p>The worker writes the notes to a CSV file. Without one, exports stay queued.</p>"
        f"<form method='post' action='/exports'>{form_fields}<button>Export the notes</button></form>"
        f"<table><tr><th>#</th><th>Status</th><th>File</th></tr>{table}</table>",
    )
