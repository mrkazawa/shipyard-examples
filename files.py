"""Files the app keeps across deploys, such as uploads.

Shipyard gives each project its own disk and mounts it at the folder in
SHIPYARD_FILES_DIR (/data). Only that folder survives a deploy: anything
written anywhere else is gone when the app is rebuilt from git. Run
locally, the files go to ./data instead.
"""

import html
import os
import re
from pathlib import Path

UPLOADS = Path(os.environ.get("SHIPYARD_FILES_DIR", "data")) / "uploads"
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MiB a file; the whole disk is 1 GiB
NAME_LIMIT = 100
UNSAFE = re.compile(r"[^A-Za-z0-9._-]")


def safe_name(name: str) -> str:
    """The uploaded name, reduced to one that stays inside UPLOADS: no
    folders, no leading dot, only letters, digits, '.', '_' and '-'."""
    cleaned = UNSAFE.sub("_", Path(name).name).lstrip(".")[:NAME_LIMIT]
    return cleaned or "upload"


def save(name: str, data: bytes) -> str:
    """Writes the file into UPLOADS; returns the name it was saved under."""
    UPLOADS.mkdir(parents=True, exist_ok=True)
    saved = safe_name(name)
    (UPLOADS / saved).write_bytes(data)
    return saved


def saved_files() -> list[tuple[str, int]]:
    """Each saved file's name and size in bytes."""
    if not UPLOADS.is_dir():
        return []
    return sorted((path.name, path.stat().st_size) for path in UPLOADS.iterdir() if path.is_file())


def stored_path(name: str) -> Path | None:
    """The saved file called `name`, or None: never a path outside UPLOADS."""
    if name != safe_name(name):
        return None
    path = UPLOADS / name
    return path if path.is_file() else None


def files_page(form_fields: str = "") -> str:
    """The /files page: an upload form and the files saved so far.
    `form_fields` carries a framework's CSRF token, if it needs one."""
    rows = "".join(
        f"<li><a href='/files/{html.escape(name)}'>{html.escape(name)}</a> ({size} bytes)</li>"
        for name, size in saved_files()
    )
    return (
        "<h1>Files on Shipyard</h1>"
        f"<p>Saved in <code>{html.escape(str(UPLOADS))}</code>, on the project's own disk: kept across deploys.</p>"
        "<form method='post' action='/files' enctype='multipart/form-data'>"
        f"{form_fields}<input type='file' name='file' required> <button>Upload</button></form>"
        f"<ul>{rows or '<li>No files yet.</li>'}</ul>"
    )
