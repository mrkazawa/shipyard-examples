"""Django on Shipyard. Railpack runs `manage.py migrate`, then gunicorn with
WSGI_APPLICATION; the database comes from the DB_* variables Shipyard injects."""

import os
from pathlib import Path

import pymysql

# PyMySQL stands in for mysqlclient (no C build); Django checks the version.
pymysql.version_info = (2, 2, 1, "final", 0)
pymysql.install_as_MySQLdb()

BASE_DIR = Path(__file__).resolve().parent.parent
# Set DJANGO_SECRET_KEY in Shipyard's Environment; the fallback is for local runs.
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "local-only-not-secret")
DEBUG = False
ALLOWED_HOSTS = ["*"]
INSTALLED_APPS = ["django.contrib.contenttypes", "django.contrib.auth"]
# CSRF: the /files upload form carries a token, so another site can't post to it.
MIDDLEWARE = ["django.middleware.common.CommonMiddleware", "django.middleware.csrf.CsrfViewMiddleware"]
# The site's own address, which Shipyard sets: Django checks a form's Origin against it.
CSRF_TRUSTED_ORIGINS = [os.environ["APP_URL"]] if os.environ.get("APP_URL") else []
ROOT_URLCONF = "site_app.urls"
WSGI_APPLICATION = "site_app.wsgi.application"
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
USE_TZ = True
