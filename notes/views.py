"""The pages. Each view shows one thing a Shipyard project has; README.md lists them."""

import logging
import os
from http import HTTPStatus

from django.db import connection
from django.http import FileResponse, Http404, HttpResponse, HttpResponseBadRequest, HttpResponseRedirect, JsonResponse
from django.shortcuts import render
from django.urls import reverse
from django.views.decorators.http import require_GET, require_http_methods

import files

from .forms import NoteForm
from .models import SHOWN, Export, Note
from .visits import count_visit

log = logging.getLogger(__name__)


def see_other(name: str) -> HttpResponseRedirect:
    """Back to a page after its form was posted: the browser then GETs it."""
    return HttpResponseRedirect(reverse(name), status=HTTPStatus.SEE_OTHER)


@require_GET
def home(request):
    context = {
        # Your own variable: set GREETING in the Variables tab, then Restart.
        "greeting": os.environ.get("GREETING", "Hello from Django."),
        "notes": Note.objects.count(),
        "files": len(files.saved_files()),
        "queued": Export.objects.filter(status=Export.Status.QUEUED).count(),
        "visits": count_visit(),
    }
    return render(request, "notes/home.html", context)


@require_GET
def up(request):
    """The health check (Settings > Health check: /up): quick, and no database,
    so a slow query never makes Shipyard restart the app."""
    return HttpResponse("ok")


@require_GET
def database(request):
    with connection.cursor() as cursor:
        cursor.execute("SELECT VERSION()")
        return JsonResponse({"ok": True, "version": cursor.fetchone()[0]})


@require_http_methods(["GET", "POST"])
def notes(request):
    form = NoteForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        log.info("note %s added", form.save().id)
        return see_other("notes")
    status = HTTPStatus.BAD_REQUEST if request.method == "POST" else HTTPStatus.OK
    return render(request, "notes/notes.html", {"form": form, "notes": Note.objects.all()[:SHOWN]}, status=status)


@require_http_methods(["GET", "POST"])
def uploads(request):
    if request.method == "GET":
        return render(request, "notes/files.html", {"files": files.saved_files(), "folder": files.UPLOADS})
    upload = request.FILES.get("file")
    if upload is None:
        return HttpResponseBadRequest("choose a file")
    if upload.size > files.MAX_UPLOAD_BYTES:
        return HttpResponse("the file is larger than 10 MiB", status=HTTPStatus.REQUEST_ENTITY_TOO_LARGE)
    log.info("file %s saved", files.save(upload.name, upload.read()))
    return see_other("files")


@require_GET
def download(request, name):
    path = files.stored_path(name)
    if path is None:
        log.warning("no file called %r", name)
        raise Http404
    return FileResponse(path.open("rb"), as_attachment=True, filename=name)


@require_http_methods(["GET", "POST"])
def exports(request):
    """A POST only queues the work: `manage.py work` does it, so this page answers at once."""
    if request.method == "POST":
        log.info("export %s queued", Export.objects.create().id)
        return see_other("exports")
    return render(request, "notes/exports.html", {"exports": Export.objects.all()[:SHOWN]})
