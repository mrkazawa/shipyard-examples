"""`python manage.py seed`: adds a few sample notes.

On Shipyard: Logs > Run a command. A command runs inside the running app,
with its variables, database and files disk, and its output shows where it
was started. Shipyard stops one after 90 seconds: longer work belongs in
the worker (work.py).
"""

import logging

from django.core.management.base import BaseCommand

from notes.models import Note

SAMPLES = ("Deployed on Shipyard.", "Rows live in the project's database.", "A redeploy keeps them.")
log = logging.getLogger(__name__)


class Command(BaseCommand):
    help = "Adds a few sample notes."

    def handle(self, *args, **options):
        Note.objects.bulk_create(Note(body=body) for body in SAMPLES)
        log.info("seed: added %s notes", len(SAMPLES))
