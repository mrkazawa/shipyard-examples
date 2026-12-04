"""Gradio on Shipyard: the demo is mounted on a FastAPI app at /ui. Railpack
sees FastAPI in main.py and starts it as `uvicorn main:app`."""

import os

import gradio as gr
import uvicorn
from fastapi import FastAPI
from fastapi.responses import HTMLResponse

from db import database_version

DEFAULT_PORT = "8080"

api = FastAPI()


@api.get("/", response_class=HTMLResponse)
def home():
    return "<h1>Gradio on Shipyard</h1><p>The demo is at <a href='/ui'>/ui</a>, the database check at <a href='/db'>/db</a>.</p>"


@api.get("/db")
def db():
    return {"ok": True, "version": database_version()}


def reverse(text: str) -> str:
    return text[::-1]


demo = gr.Interface(fn=reverse, inputs="text", outputs="text", title="Reverse a sentence")
app = gr.mount_gradio_app(api, demo, path="/ui")

if __name__ == "__main__":
    # `python main.py` locally; on Shipyard, Railpack runs uvicorn itself.
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", DEFAULT_PORT)))
