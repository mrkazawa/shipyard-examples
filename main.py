"""Flask on Shipyard. Railpack finds `app` in main.py and starts gunicorn (main:app)."""

from flask import Flask

from db import database_version

app = Flask(__name__)


@app.get("/")
def home():
    return "<h1>Flask on Shipyard</h1><p>The database check is at <a href='/db'>/db</a>.</p>"


@app.get("/db")
def db():
    return {"ok": True, "version": database_version()}
