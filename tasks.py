"""Commands to run by hand or on a schedule, inside the running app.

    python tasks.py seed     Logs > Run a command: adds a few sample notes
    python tasks.py prune    Tasks > Scheduled tasks, `0 2 * * *` (02:00 WIB):
                             removes exports older than a week, and their files

A command has the app's variables, database and files disk, and its
output shows where it was started. Shipyard stops one after 90 seconds
(a scheduled task after 10 minutes): longer work belongs in worker.py.
"""

import logging
import sys

import db
import files

KEEP_DAYS = 7
SAMPLES = ("Deployed on Shipyard.", "Rows live in the project's database.", "A redeploy keeps them.")
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("tasks")


def seed() -> None:
    for body in SAMPLES:
        db.add_note(body)
    log.info("seed: added %s notes", len(SAMPLES))


def prune() -> None:
    old = db.old_exports(KEEP_DAYS)
    for export_id, file in old:
        if file:
            files.delete(file)
        db.delete_export(export_id)
    log.info("prune: removed %s exports older than %s days", len(old), KEEP_DAYS)


COMMANDS = {"seed": seed, "prune": prune}

if __name__ == "__main__":
    command = COMMANDS.get(sys.argv[1] if len(sys.argv) > 1 else "")
    if command is None:
        sys.exit(f"usage: python tasks.py {'|'.join(COMMANDS)}")
    db.migrate()
    command()
