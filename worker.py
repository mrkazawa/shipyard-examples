"""The background worker: slow work, done outside the web requests.

On Shipyard: Tasks > Background worker, command `python worker.py`.
It runs beside the web server, in the same container, with the same
variables, database and files disk; what it prints shows in the Logs tab.
Shipyard starts it again within a minute of a deploy, a restart or a crash.
"""

import csv
import io
import logging
import time

import db
import files

POLL_SECONDS = 2
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("worker")


def export_notes(export_id: int) -> str:
    """Writes every note to a CSV file on the files disk; returns its name."""
    text = io.StringIO()
    table = csv.writer(text)
    table.writerow(["id", "note", "written at"])
    table.writerows(db.notes(limit=100_000))
    return files.save(f"notes-{export_id}.csv", text.getvalue().encode())


def work_once() -> bool:
    """Does the oldest waiting export; False when none waits."""
    export_id = db.next_export()
    if export_id is None:
        return False
    try:
        name = export_notes(export_id)
    except Exception:  # one bad job must not stop the worker
        log.exception("export %s failed", export_id)
        db.fail_export(export_id)
        return True
    db.finish_export(export_id, name)
    log.info("export %s done: %s", export_id, name)
    return True


def main() -> None:
    db.migrate()
    log.info("worker started: looking for exports every %s s", POLL_SECONDS)
    while True:
        if not work_once():
            time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
