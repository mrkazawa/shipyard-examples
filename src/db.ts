// The project's database: MariaDB, through DATABASE_URL, which Shipyard sets
// (it also sets DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME and DB_PASSWORD).
//
// Each project may hold 20 connections at once, so the pool is small: the
// web server and the worker each keep at most POOL_SIZE open.
import mysql, { ResultSetHeader, RowDataPacket } from "mysql2/promise";

const POOL_SIZE = 3;
const CONNECT_TIMEOUT_MS = 5000;
const NOTE_LIMIT = 280; // characters; the column's size
const SHOWN = 50; // rows a page lists, newest first
const TABLES = [
  `CREATE TABLE IF NOT EXISTS notes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    body VARCHAR(${NOTE_LIMIT}) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS exports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    status VARCHAR(10) NOT NULL DEFAULT 'queued',
    file VARCHAR(120) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
];

export interface Note {
  id: number;
  body: string;
  created_at: string;
}

export interface Export {
  id: number;
  status: "queued" | "done" | "failed";
  file: string | null;
  created_at: string;
}

type Value = string | number;

const pool = mysql.createPool({
  uri: process.env.DATABASE_URL,
  connectionLimit: POOL_SIZE,
  connectTimeout: CONNECT_TIMEOUT_MS,
  dateStrings: true, // created_at as the database writes it: "2026-01-31 09:30:00"
});

// Runs one SELECT. The values travel apart from the SQL: no injection.
async function select<Row>(sql: string, values: Value[] = []): Promise<Row[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(sql, values);
  return rows as Row[];
}

// Runs one statement that changes rows; an INSERT's new id is in `insertId`.
async function change(sql: string, values: Value[] = []): Promise<ResultSetHeader> {
  const [result] = await pool.execute<ResultSetHeader>(sql, values);
  return result;
}

// Creates the tables that are missing. The app runs it at every start.
export async function migrate(): Promise<void> {
  for (const table of TABLES) await change(table);
}

// A pool keeps its connections open, and an open connection keeps Node
// running: a command or a worker that is done must close it to exit.
export function close(): Promise<void> {
  return pool.end();
}

export async function databaseVersion(): Promise<string> {
  const [row] = await select<{ version: string }>("SELECT VERSION() AS version");
  return row.version;
}

// Returns the new note's id.
export async function addNote(body: string): Promise<number> {
  const result = await change("INSERT INTO notes (body) VALUES (?)", [body.slice(0, NOTE_LIMIT)]);
  return result.insertId;
}

// Newest first: the ones a page shows.
export function recentNotes(): Promise<Note[]> {
  return select<Note>(`SELECT id, body, created_at FROM notes ORDER BY id DESC LIMIT ${SHOWN}`);
}

export function allNotes(): Promise<Note[]> {
  return select<Note>("SELECT id, body, created_at FROM notes ORDER BY id DESC");
}

async function count(sql: string): Promise<number> {
  const [row] = await select<{ total: number }>(sql);
  return row.total;
}

export function countNotes(): Promise<number> {
  return count("SELECT COUNT(*) AS total FROM notes");
}

// A row the worker will find: the web page never does the work itself.
// Returns the export's id.
export async function queueExport(): Promise<number> {
  const result = await change("INSERT INTO exports () VALUES ()");
  return result.insertId;
}

// Newest first.
export function recentExports(): Promise<Export[]> {
  return select<Export>(`SELECT id, status, file, created_at FROM exports ORDER BY id DESC LIMIT ${SHOWN}`);
}

export function countQueued(): Promise<number> {
  return count("SELECT COUNT(*) AS total FROM exports WHERE status = 'queued'");
}

// The oldest export still waiting, or null. Shipyard runs one worker, so none is taken twice.
export async function nextExport(): Promise<number | null> {
  const [waiting] = await select<{ id: number }>("SELECT id FROM exports WHERE status = 'queued' ORDER BY id LIMIT 1");
  return waiting ? waiting.id : null;
}

export async function finishExport(id: number, file: string): Promise<void> {
  await change("UPDATE exports SET status = 'done', file = ? WHERE id = ?", [file, id]);
}

export async function failExport(id: number): Promise<void> {
  await change("UPDATE exports SET status = 'failed' WHERE id = ?", [id]);
}

// Every export made more than `days` days ago.
export function oldExports(days: number): Promise<Pick<Export, "id" | "file">[]> {
  return select("SELECT id, file FROM exports WHERE created_at < NOW() - INTERVAL ? DAY", [days]);
}

export async function deleteExport(id: number): Promise<void> {
  await change("DELETE FROM exports WHERE id = ?", [id]);
}
