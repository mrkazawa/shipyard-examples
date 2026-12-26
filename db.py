"""The project's database: MariaDB, through the DB_* variables Shipyard sets.

Each project may hold 20 connections at once, so every call here opens
one and closes it again: nothing stays open between requests.
"""

import os

import pymysql

CONNECT_TIMEOUT_SECONDS = 5
NOTE_LIMIT = 280  # characters; the column's size
SHOWN = 50  # rows a page lists, newest first
TABLES = (
    f"""CREATE TABLE IF NOT EXISTS notes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        body VARCHAR({NOTE_LIMIT}) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
    """CREATE TABLE IF NOT EXISTS exports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        status VARCHAR(10) NOT NULL DEFAULT 'queued',
        file VARCHAR(120) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
)


def connect() -> pymysql.connections.Connection:
    return pymysql.connect(
        host=os.environ["DB_HOST"],
        port=int(os.environ["DB_PORT"]),
        user=os.environ["DB_USERNAME"],
        password=os.environ["DB_PASSWORD"],
        database=os.environ["DB_DATABASE"],
        connect_timeout=CONNECT_TIMEOUT_SECONDS,
        autocommit=True,
    )


def rows(sql: str, args: tuple = ()) -> list[tuple]:
    """Runs one statement and returns what it selected."""
    with connect() as connection, connection.cursor() as cursor:
        cursor.execute(sql, args)  # args are sent apart from the SQL: no injection
        return list(cursor.fetchall())


def insert(sql: str, args: tuple = ()) -> int:
    """Runs one INSERT and returns the new row's id."""
    with connect() as connection, connection.cursor() as cursor:
        cursor.execute(sql, args)
        return cursor.lastrowid


def migrate() -> None:
    """Creates the tables that are missing. The app runs it at every start."""
    for table in TABLES:
        rows(table)


def database_version() -> str:
    return rows("SELECT VERSION()")[0][0]


def add_note(body: str) -> int:
    return insert("INSERT INTO notes (body) VALUES (%s)", (body[:NOTE_LIMIT],))


def notes(limit: int = SHOWN) -> list[tuple]:
    """(id, body, created_at), newest first."""
    return rows("SELECT id, body, created_at FROM notes ORDER BY id DESC LIMIT %s", (limit,))


def count_notes() -> int:
    return rows("SELECT COUNT(*) FROM notes")[0][0]


def queue_export() -> int:
    """A row the worker will find: the web page never does the work itself."""
    return insert("INSERT INTO exports () VALUES ()")


def exports() -> list[tuple]:
    """(id, status, file, created_at), newest first."""
    return rows("SELECT id, status, file, created_at FROM exports ORDER BY id DESC LIMIT %s", (SHOWN,))


def count_queued() -> int:
    return rows("SELECT COUNT(*) FROM exports WHERE status = 'queued'")[0][0]


def next_export() -> int | None:
    """The oldest export still waiting. Shipyard runs one worker, so none is taken twice."""
    waiting = rows("SELECT id FROM exports WHERE status = 'queued' ORDER BY id LIMIT 1")
    return waiting[0][0] if waiting else None


def finish_export(export_id: int, file: str) -> None:
    rows("UPDATE exports SET status = 'done', file = %s WHERE id = %s", (file, export_id))


def fail_export(export_id: int) -> None:
    rows("UPDATE exports SET status = 'failed' WHERE id = %s", (export_id,))


def old_exports(days: int) -> list[tuple]:
    """(id, file) of every export made more than `days` days ago."""
    return rows("SELECT id, file FROM exports WHERE created_at < NOW() - INTERVAL %s DAY", (days,))


def delete_export(export_id: int) -> None:
    rows("DELETE FROM exports WHERE id = %s", (export_id,))
