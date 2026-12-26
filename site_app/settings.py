"""Django on Shipyard. Railpack runs `python manage.py migrate`, then gunicorn
with WSGI_APPLICATION on $PORT, at every start. README.md lists what the
example shows; the app itself is in notes/."""

import os
from pathlib import Path

import pymysql

# PyMySQL stands in for mysqlclient (no C build); Django checks the version.
pymysql.version_info = (2, 2, 1, "final", 0)
pymysql.install_as_MySQLdb()

REDIS_TIMEOUT_SECONDS = 2

BASE_DIR = Path(__file__).resolve().parent.parent
# Set DJANGO_SECRET_KEY in the Variables tab; the fallback is for local runs.
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "local-only-not-secret")
DEBUG = False
ALLOWED_HOSTS = ["*"]
INSTALLED_APPS = ["notes"]
# CSRF: every form carries a token, so another site can't post to it.
MIDDLEWARE = ["django.middleware.common.CommonMiddleware", "django.middleware.csrf.CsrfViewMiddleware"]
# The site's own address, which Shipyard sets: Django checks a form's Origin against it.
CSRF_TRUSTED_ORIGINS = [os.environ["APP_URL"]] if os.environ.get("APP_URL") else []
ROOT_URLCONF = "site_app.urls"
WSGI_APPLICATION = "site_app.wsgi.application"
TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates", "APP_DIRS": True}]

# The project's database: MariaDB, through the DB_* variables Shipyard sets.
# Each project may hold 20 connections at once. Django opens one per request
# and closes it when the request ends (CONN_MAX_AGE is 0), so none stays open.
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.mysql",
        "HOST": os.environ.get("DB_HOST", ""),
        "PORT": os.environ.get("DB_PORT", "3306"),
        "NAME": os.environ.get("DB_DATABASE", ""),
        "USER": os.environ.get("DB_USERNAME", ""),
        "PASSWORD": os.environ.get("DB_PASSWORD", ""),
    }
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
USE_TZ = True  # times are stored in UTC,
TIME_ZONE = "Asia/Jakarta"  # and shown in the time zone Shipyard's schedules use

# Redis, once the project has one (Settings > Redis): Shipyard then sets
# REDIS_URL, and Django's cache uses it. It holds 96 MB: use it for caches,
# sessions and queues, not for records. Without it the cache is in memory.
REDIS_URL = os.environ.get("REDIS_URL")
if REDIS_URL:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": REDIS_URL,
            "OPTIONS": {"socket_timeout": REDIS_TIMEOUT_SECONDS, "socket_connect_timeout": REDIS_TIMEOUT_SECONDS},
        }
    }

# Uploads: Django keeps a small one in memory and a larger one in a temporary
# file; notes/views.py refuses one past files.MAX_UPLOAD_BYTES (HTTP 413).

# What the app prints is the Logs tab, kept 14 days; a level colours the line.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"level": {"format": "%(levelname)s %(message)s"}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "level"}},
    "root": {"handlers": ["console"], "level": "INFO"},
}
