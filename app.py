"""Plotly Dash on Shipyard. The Procfile starts gunicorn with app:server,
the Flask server Dash runs on, so plain Flask routes (like /db and /files)
live beside it."""

import pandas as pd
import plotly.express as px
from dash import Dash, dcc, html
from flask import abort, redirect, request, send_file

import files
from db import database_version

app = Dash(__name__)
server = app.server
server.config["MAX_CONTENT_LENGTH"] = files.MAX_UPLOAD_BYTES  # larger: HTTP 413

frame = pd.DataFrame({"day": [1, 2, 3, 4, 5], "requests": [3, 5, 2, 8, 6]})
app.layout = html.Div(
    [
        html.H1("Plotly Dash on Shipyard"),
        html.P(
            [
                "The database check is at ",
                html.A("/db", href="/db"),
                ", uploads kept across deploys at ",
                html.A("/files", href="/files"),
                ".",
            ]
        ),
        dcc.Graph(figure=px.line(frame, x="day", y="requests")),
    ]
)


@server.get("/db")
def db():
    return {"ok": True, "version": database_version()}


@server.get("/files")
def list_files():
    return files.files_page()


@server.post("/files")
def upload():
    upload = request.files.get("file")
    if upload is None or not upload.filename:
        abort(400, "choose a file")
    files.save(upload.filename, upload.read())
    return redirect("/files", code=303)


@server.get("/files/<name>")
def download(name: str):
    path = files.stored_path(name)
    if path is None:
        abort(404)
    return send_file(path, as_attachment=True)
