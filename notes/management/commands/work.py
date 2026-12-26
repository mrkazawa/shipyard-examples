"""`python manage.py work`: the background worker, for slow work done outside the web requests.

On Shipyard: Tasks > Background worker, command `python manage.py work`.
It runs beside the web server, in the same container, with the same
variables, database and files disk; what it prints shows in the Logs tab.
Shipyard starts it again within a minute of a deploy, a restart or a crash.
"""

import csv
import io
import logging
import time

from django.core.management.base import BaseCommand
from django.db import close_old_connections

import files
from notes.models import Export, Note

POLL_SECONDS = 2
log = logging.getLogger(__name__)


def export_notes(export: Export) -> str:
    """Writes every note to a CSV file on the files disk; returns its name."""
    text = io.StringIO()
    table = csv.writer(text)
    table.writerow(["id", "note", "written at"])
    table.writerows(Note.objects.values_list("id", "body", "created_at").iterator())
    return files.save(f"notes-{export.id}.csv", text.getvalue().encode())


def work_once() -> bool:
    """Does the oldest waiting export; False when none waits.
    Shipyard runs one worker, so none is taken twice."""
    export = Export.objects.filter(status=Export.Status.QUEUED).order_by("id").first()
    if export is None:
        return False
    try:
        name = export_notes(export)
    except Exception:  # one bad job must not stop the worker
        log.exception("export %s failed", export.id)
        export.status = Export.Status.FAILED
        export.save()
        return True
    export.status, export.file = Export.Status.DONE, name
    export.save()
    log.info("export %s done: %s", export.id, name)
    return True


class Command(BaseCommand):
    help = "Writes each queued export; never exits."

    def handle(self, *args, **options):
        log.info("worker started: looking for exports every %s s", POLL_SECONDS)
        while True:
            # A web request closes its connection at its end; this loop has no
            # requests, so it does the same itself and never holds a stale one.
            close_old_connections()
            if not work_once():
                time.sleep(POLL_SECONDS)
