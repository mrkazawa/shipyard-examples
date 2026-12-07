"""FastAPI on Shipyard. Railpack finds `app` in main.py and starts uvicorn (main:app)."""

from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse

import files
from db import database_version

app = FastAPI()


@app.get("/", response_class=HTMLResponse)
def home():
    return (
        "<h1>FastAPI on Shipyard</h1><p>The database check is at <a href='/db'>/db</a>,"
        " uploads kept across deploys at <a href='/files'>/files</a>.</p>"
    )


@app.get("/db")
def db():
    return {"ok": True, "version": database_version()}


@app.get("/files", response_class=HTMLResponse)
def list_files():
    return files.files_page()


@app.post("/files")
async def upload(file: UploadFile):  # a form upload: needs python-multipart
    data = await file.read(files.MAX_UPLOAD_BYTES + 1)
    if len(data) > files.MAX_UPLOAD_BYTES:
        raise HTTPException(413, "the file is larger than 10 MiB")
    files.save(file.filename or "", data)
    return RedirectResponse("/files", status_code=303)


@app.get("/files/{name}")
def download(name: str):
    path = files.stored_path(name)
    if path is None:
        raise HTTPException(404)
    return FileResponse(path, filename=name)
