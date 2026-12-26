"""`python manage.py prune`: removes exports older than a week, and their files.

On Shipyard: Tasks > Scheduled tasks, `0 2 * * *` (every day at 02:00,
Jakarta time). Shipyard stops a scheduled task after 10 minutes.
"""

import logging
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

import files
from notes.models import Export

KEEP_DAYS = 7
log = logging.getLogger(__name__)


class Command(BaseCommand):
    help = f"Removes exports older than {KEEP_DAYS} days, and their files."

    def handle(self, *args, **options):
        old = Export.objects.filter(created_at__lt=timezone.now() - timedelta(days=KEEP_DAYS))
        for name in old.exclude(file=None).values_list("file", flat=True):
            files.delete(name)
        removed, _ = old.delete()
        log.info("prune: removed %s exports older than %s days", removed, KEEP_DAYS)
