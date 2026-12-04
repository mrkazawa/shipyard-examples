from django.db import connection
from django.http import HttpResponse, JsonResponse
from django.urls import path


def home(request):
    return HttpResponse("<h1>Django on Shipyard</h1><p>The database check is at <a href='/db'>/db</a>.</p>")


def db(request):
    with connection.cursor() as cursor:
        cursor.execute("SELECT VERSION()")
        return JsonResponse({"ok": True, "version": cursor.fetchone()[0]})


urlpatterns = [path("", home), path("db", db)]
