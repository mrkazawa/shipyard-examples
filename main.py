"""FastAPI on Shipyard. Railpack finds `app` in main.py and starts uvicorn (main:app)."""

from fastapi import FastAPI
from fastapi.responses import HTMLResponse

from db import database_version

app = FastAPI()


@app.get("/", response_class=HTMLResponse)
def home():
    return "<h1>FastAPI on Shipyard</h1><p>The database check is at <a href='/db'>/db</a>.</p>"


@app.get("/db")
def db():
    return {"ok": True, "version": database_version()}
