"""Flask on Shipyard. Railpack finds `app` in main.py and starts gunicorn (main:app)."""

from flask import Flask, abort, redirect, request, send_file

import files
from db import database_version

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = files.MAX_UPLOAD_BYTES  # larger: HTTP 413


@app.get("/")
def home():
    return (
        "<h1>Flask on Shipyard</h1><p>The database check is at <a href='/db'>/db</a>,"
        " uploads kept across deploys at <a href='/files'>/files</a>.</p>"
    )


@app.get("/db")
def db():
    return {"ok": True, "version": database_version()}


@app.get("/files")
def list_files():
    return files.files_page()


@app.post("/files")
def upload():
    upload = request.files.get("file")
    if upload is None or not upload.filename:
        abort(400, "choose a file")
    files.save(upload.filename, upload.read())
    return redirect("/files", code=303)


@app.get("/files/<name>")
def download(name: str):
    path = files.stored_path(name)
    if path is None:
        abort(404)
    return send_file(path, as_attachment=True)
