"""The database Shipyard gives the app, through the DB_* variables it injects."""

import os

import pymysql

CONNECT_TIMEOUT_SECONDS = 5


def database_version() -> str:
    """Run one real query; raises if the database can't be reached."""
    connection = pymysql.connect(
        host=os.environ["DB_HOST"],
        port=int(os.environ["DB_PORT"]),
        user=os.environ["DB_USERNAME"],
        password=os.environ["DB_PASSWORD"],
        database=os.environ["DB_DATABASE"],
        connect_timeout=CONNECT_TIMEOUT_SECONDS,
    )
    with connection, connection.cursor() as cursor:
        cursor.execute("SELECT VERSION()")
        return cursor.fetchone()[0]
