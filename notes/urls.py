from django.urls import path

from . import views

urlpatterns = [
    path("", views.home, name="home"),
    path("up", views.up, name="up"),
    path("db", views.database, name="database"),
    path("notes", views.notes, name="notes"),
    path("files", views.uploads, name="files"),
    path("files/<str:name>", views.download, name="download"),
    path("exports", views.exports, name="exports"),
]
