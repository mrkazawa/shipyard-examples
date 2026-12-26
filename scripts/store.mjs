// The database and the files disk, for worker.mjs and tasks.mjs.
//
// These two run with plain Node, outside Next, so they can't import the
// TypeScript in lib/ (Next compiles that into .next/ for the pages only).
// The few queries they need are here instead; lib/db.ts and lib/files.ts
// explain the variables. The tables are made by the web app at its start
// (instrumentation.ts), and these run beside it, in the same container.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import mysql from "mysql2/promise";

const UPLOADS = join(process.env.SHIPYARD_FILES_DIR || "data", "uploads");
const NOTE_LIMIT = 280; // characters; the column's size

// One connection is enough for a script; the project may hold 20 in all.
const pool = mysql.createPool({ uri: process.env.DATABASE_URL, connectionLimit: 1 });

/** Runs one statement; the values are escaped by the driver: no injection. */
async function query(sql, values = []) {
  const [result] = await pool.query(sql, values);
  return result;
}

/** Closes the connection, so a command can end. */
export function close() {
  return pool.end();
}

export async function addNote(body) {
  const { insertId } = await query("INSERT INTO notes (body) VALUES (?)", [body.slice(0, NOTE_LIMIT)]);
  return insertId;
}

/** Every note, oldest first: { id, body, created_at }. */
export function allNotes() {
  return query("SELECT id, body, created_at FROM notes ORDER BY id");
}

/** The oldest export still waiting, or null. Shipyard runs one worker, so none is taken twice. */
export async function nextExport() {
  const waiting = await query("SELECT id FROM exports WHERE status = 'queued' ORDER BY id LIMIT 1");
  return waiting.length > 0 ? waiting[0].id : null;
}

export function finishExport(id, file) {
  return query("UPDATE exports SET status = 'done', file = ? WHERE id = ?", [file, id]);
}

export function failExport(id) {
  return query("UPDATE exports SET status = 'failed' WHERE id = ?", [id]);
}

/** { id, file } of every export made more than `days` days ago. */
export function oldExports(days) {
  return query("SELECT id, file FROM exports WHERE created_at < NOW() - INTERVAL ? DAY", [days]);
}

export function deleteExport(id) {
  return query("DELETE FROM exports WHERE id = ?", [id]);
}

/** Writes a file on the files disk, where /files lists it. */
export async function saveFile(name, text) {
  await mkdir(UPLOADS, { recursive: true });
  await writeFile(join(UPLOADS, basename(name)), text);
}

/** Removes a file from the files disk; one already gone is fine. */
export function deleteFile(name) {
  return rm(join(UPLOADS, basename(name)), { force: true });
}
