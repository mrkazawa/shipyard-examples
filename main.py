"""Gradio on Shipyard: the demo is mounted on a FastAPI app at /ui. Railpack
sees FastAPI in main.py and starts it as `uvicorn main:app`."""

import os

import gradio as gr
import uvicorn
from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse

import files
from db import database_version

DEFAULT_PORT = "8080"

api = FastAPI()


@api.get("/", response_class=HTMLResponse)
def home():
    return (
        "<h1>Gradio on Shipyard</h1><p>The demo is at <a href='/ui'>/ui</a>, the database check at"
        " <a href='/db'>/db</a>, uploads kept across deploys at <a href='/files'>/files</a>.</p>"
    )


@api.get("/db")
def db():
    return {"ok": True, "version": database_version()}


@api.get("/files", response_class=HTMLResponse)
def list_files():
    return files.files_page()


@api.post("/files")
async def upload(file: UploadFile):  # a form upload: python-multipart comes with gradio
    data = await file.read(files.MAX_UPLOAD_BYTES + 1)
    if len(data) > files.MAX_UPLOAD_BYTES:
        raise HTTPException(413, "the file is larger than 10 MiB")
    files.save(file.filename or "", data)
    return RedirectResponse("/files", status_code=303)


@api.get("/files/{name}")
def download(name: str):
    path = files.stored_path(name)
    if path is None:
        raise HTTPException(404)
    return FileResponse(path, filename=name)


def reverse(text: str) -> str:
    return text[::-1]


demo = gr.Interface(fn=reverse, inputs="text", outputs="text", title="Reverse a sentence")
app = gr.mount_gradio_app(api, demo, path="/ui")

if __name__ == "__main__":
    # `python main.py` locally; on Shipyard, Railpack runs uvicorn itself.
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", DEFAULT_PORT)))
