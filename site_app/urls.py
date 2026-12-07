import files
from django.db import connection
from django.http import FileResponse, Http404, HttpResponse, HttpResponseBadRequest, JsonResponse
from django.middleware.csrf import get_token
from django.shortcuts import redirect
from django.urls import path


def home(request):
    return HttpResponse(
        "<h1>Django on Shipyard</h1><p>The database check is at <a href='/db'>/db</a>,"
        " uploads kept across deploys at <a href='/files'>/files</a>.</p>"
    )


def db(request):
    with connection.cursor() as cursor:
        cursor.execute("SELECT VERSION()")
        return JsonResponse({"ok": True, "version": cursor.fetchone()[0]})


def files_view(request):
    """GET: the upload form and the saved files. POST: one more file."""
    if request.method != "POST":
        token = f"<input type='hidden' name='csrfmiddlewaretoken' value='{get_token(request)}'>"
        return HttpResponse(files.files_page(form_fields=token))
    upload = request.FILES.get("file")
    if upload is None:
        return HttpResponseBadRequest("choose a file")
    if upload.size > files.MAX_UPLOAD_BYTES:
        return HttpResponse("the file is larger than 10 MiB", status=413)
    files.save(upload.name, upload.read())
    return redirect("/files", permanent=False)


def download(request, name):
    found = files.stored_path(name)
    if found is None:
        raise Http404
    return FileResponse(found.open("rb"), as_attachment=True, filename=name)


urlpatterns = [path("", home), path("db", db), path("files", files_view), path("files/<str:name>", download)]
