"""Streamlit on Shipyard: one script, rerun top to bottom on every
interaction. The Procfile starts it with `streamlit run app.py`.

Each section shows one thing a Shipyard project has; README.md lists them.
"""

import logging
import os

import pymysql
import streamlit as st

import cache
import db
import files

# What the app prints is the Logs tab, kept 14 days; a level colours the line.
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("app")


@st.cache_resource
def create_tables() -> None:
    """Cached, so it runs once at the app's start and not at every rerun."""
    db.migrate()


def show_database() -> None:
    """The database check; nothing below it works without one, so the page stops here."""
    try:
        create_tables()
        st.success(f"Database reachable: {db.database_version()}")
    except (pymysql.MySQLError, KeyError) as error:  # KeyError: a DB_* variable is missing
        log.error("database not reachable: %s", error)
        st.error(f"Database not reachable: {error}")
        st.stop()


def show_notes() -> None:
    st.header("Notes")
    with st.form("note", clear_on_submit=True):
        body = st.text_input("A note", max_chars=db.NOTE_LIMIT).strip()
        if st.form_submit_button("Add") and body:
            log.info("note %s added", db.add_note(body))
    saved = db.notes()
    st.caption(f"{db.count_notes()} notes in the project's database, newest first.")
    for _, body, written in saved:
        st.text(f"{written:%Y-%m-%d %H:%M}  {body}")


def show_files() -> None:
    st.header("Files")
    st.caption(f"Saved in {files.UPLOADS}, on the project's own disk: kept across deploys.")
    # In a form, so a file is saved once, when Upload is pressed, and not at every rerun.
    with st.form("upload", clear_on_submit=True):
        upload = st.file_uploader("A file")  # .streamlit/config.toml caps it at 10 MB
        if st.form_submit_button("Upload") and upload is not None:
            log.info("file %s saved", files.save(upload.name, upload.getvalue()))
    saved = dict(files.saved_files())
    if not saved:
        return
    # One file is chosen, then read: a button per file would load them all at every rerun.
    name = st.selectbox("Saved files", saved, format_func=lambda name: f"{name} ({saved[name]} bytes)")
    st.download_button("Download", (files.UPLOADS / name).read_bytes(), file_name=name)


def show_exports() -> None:
    st.header("Exports")
    st.caption("The worker writes the notes to a CSV file. Without one, exports stay queued.")
    # Only queues the work: worker.py does it, so the page answers at once.
    if st.button("Export the notes"):
        log.info("export %s queued", db.queue_export())
    st.button("Refresh")  # any press reruns the script, which reads the table again
    made = [{"#": export_id, "Status": status, "File": file or ""} for export_id, status, file, _ in db.exports()]
    st.table(made)


def show_redis() -> None:
    st.header("Redis")
    # Streamlit reruns this script on every click, so counting here each
    # time would count clicks. session_state lasts as long as the browser
    # tab's session: the visit is counted once, at its first run.
    if "visits" not in st.session_state:
        st.session_state.visits = cache.count_visit()
    visits = st.session_state.visits
    st.write(f"opened {visits} times" if visits is not None else "not added (Settings > Redis, then Restart)")


st.title("Streamlit on Shipyard")
# Your own variable: set GREETING in the Variables tab, then Restart.
st.write(os.environ.get("GREETING", "Hello from Streamlit."))
show_database()
show_notes()
show_files()
show_exports()
show_redis()
