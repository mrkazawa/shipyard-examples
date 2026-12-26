// The project's database: MariaDB, through the DATABASE_URL Shipyard sets
// (mysql://...; the DB_* variables hold the same parts). Server code only:
// pages and route handlers import it, the browser never sees the password.
//
// Each project may hold 20 connections at once, so the pool keeps a few and
// every query borrows one and gives it back.
import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

const POOL_SIZE = 3;
const CONNECT_TIMEOUT_MS = 5000;
export const NOTE_LIMIT = 280; // characters; the column's size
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

export type Note = { id: number; body: string; created_at: Date };
export type Export = { id: number; status: "queued" | "done" | "failed"; file: string | null; created_at: Date };

// One pool for the whole server. It is kept on globalThis because `next dev`
// reloads this file on every edit, and each reload would open another pool.
const shared = globalThis as typeof globalThis & { databasePool?: Pool };
const pool = (shared.databasePool ??= mysql.createPool({
  uri: process.env.DATABASE_URL,
  connectionLimit: POOL_SIZE,
  connectTimeout: CONNECT_TIMEOUT_MS,
}));

/** Runs one statement and returns what it selected. */
async function rows<Row>(sql: string, values: unknown[] = []): Promise<Row[]> {
  // The values are sent apart from the SQL text and escaped by the driver: no injection.
  const [found] = await pool.query<RowDataPacket[]>(sql, values);
  return found as Row[];
}

/** Runs one INSERT and returns the new row's id. */
async function insert(sql: string, values: unknown[] = []): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(sql, values);
  return result.insertId;
}

async function count(sql: string): Promise<number> {
  const [{ total }] = await rows<{ total: number }>(sql);
  return total;
}

/** Creates the tables that are missing. The server runs it at every start (instrumentation.ts). */
export async function migrate(): Promise<void> {
  for (const table of TABLES) await pool.query(table);
}

export async function databaseVersion(): Promise<string> {
  const [{ version }] = await rows<{ version: string }>("SELECT VERSION() AS version");
  return version;
}

export function addNote(body: string): Promise<number> {
  return insert("INSERT INTO notes (body) VALUES (?)", [body.slice(0, NOTE_LIMIT)]);
}

/** Newest first. */
export function notes(): Promise<Note[]> {
  return rows<Note>("SELECT id, body, created_at FROM notes ORDER BY id DESC LIMIT ?", [SHOWN]);
}

export function countNotes(): Promise<number> {
  return count("SELECT COUNT(*) AS total FROM notes");
}

/** A row the worker will find: the web page never does the work itself. */
export function queueExport(): Promise<number> {
  return insert("INSERT INTO exports () VALUES ()");
}

/** Newest first. */
export function exports(): Promise<Export[]> {
  return rows<Export>("SELECT id, status, file, created_at FROM exports ORDER BY id DESC LIMIT ?", [SHOWN]);
}

export function countQueued(): Promise<number> {
  return count("SELECT COUNT(*) AS total FROM exports WHERE status = 'queued'");
}
