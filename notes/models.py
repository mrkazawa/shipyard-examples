"""The tables. `db_table` names them `notes` and `exports`, as Adminer shows
them; notes/migrations/ creates them when Railpack runs `manage.py migrate`."""

from django.db import models

SHOWN = 50  # rows a page lists, newest first


class Note(models.Model):
    body = models.CharField(max_length=280)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "notes"
        ordering = ["-id"]


class Export(models.Model):
    """One request to write the notes to a CSV file: the worker does it."""

    class Status(models.TextChoices):
        QUEUED = "queued"
        DONE = "done"
        FAILED = "failed"

    status = models.CharField(max_length=10, choices=Status, default=Status.QUEUED)
    file = models.CharField(max_length=120, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "exports"
        ordering = ["-id"]
