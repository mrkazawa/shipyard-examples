// The project's database: MariaDB, through DATABASE_URL, which Shipyard sets
// (it also sets DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME and DB_PASSWORD).
//
// Each project may hold 20 connections at once, so the pool is small: the
// web server and the worker each keep at most POOL_SIZE open.
const mysql = require("mysql2/promise");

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

const pool = mysql.createPool({
  uri: process.env.DATABASE_URL,
  connectionLimit: POOL_SIZE,
  connectTimeout: CONNECT_TIMEOUT_MS,
  dateStrings: true, // created_at as the database writes it: "2026-01-31 09:30:00"
});

// Runs one statement. The values travel apart from the SQL: no injection.
async function run(sql, values = []) {
  const [result] = await pool.execute(sql, values);
  return result;
}

// Creates the tables that are missing. The app runs it at every start.
async function migrate() {
  for (const table of TABLES) await run(table);
}

// A pool keeps its connections open, and an open connection keeps Node
// running: a command or a worker that is done must close it to exit.
function close() {
  return pool.end();
}

async function databaseVersion() {
  const [row] = await run("SELECT VERSION() AS version");
  return row.version;
}

// Returns the new note's id.
async function addNote(body) {
  const result = await run("INSERT INTO notes (body) VALUES (?)", [body.slice(0, NOTE_LIMIT)]);
  return result.insertId;
}

// { id, body, created_at }, newest first: the ones a page shows.
function recentNotes() {
  return run(`SELECT id, body, created_at FROM notes ORDER BY id DESC LIMIT ${SHOWN}`);
}

function allNotes() {
  return run("SELECT id, body, created_at FROM notes ORDER BY id DESC");
}

async function count(sql) {
  const [row] = await run(sql);
  return row.total;
}

function countNotes() {
  return count("SELECT COUNT(*) AS total FROM notes");
}

// A row the worker will find: the web page never does the work itself.
// Returns the export's id.
async function queueExport() {
  const result = await run("INSERT INTO exports () VALUES ()");
  return result.insertId;
}

// { id, status, file, created_at }, newest first.
function recentExports() {
  return run(`SELECT id, status, file, created_at FROM exports ORDER BY id DESC LIMIT ${SHOWN}`);
}

function countQueued() {
  return count("SELECT COUNT(*) AS total FROM exports WHERE status = 'queued'");
}

// The oldest export still waiting, or null. Shipyard runs one worker, so none is taken twice.
async function nextExport() {
  const [waiting] = await run("SELECT id FROM exports WHERE status = 'queued' ORDER BY id LIMIT 1");
  return waiting ? waiting.id : null;
}

function finishExport(id, file) {
  return run("UPDATE exports SET status = 'done', file = ? WHERE id = ?", [file, id]);
}

function failExport(id) {
  return run("UPDATE exports SET status = 'failed' WHERE id = ?", [id]);
}

// { id, file } of every export made more than `days` days ago.
function oldExports(days) {
  return run("SELECT id, file FROM exports WHERE created_at < NOW() - INTERVAL ? DAY", [days]);
}

function deleteExport(id) {
  return run("DELETE FROM exports WHERE id = ?", [id]);
}

module.exports = {
  migrate,
  close,
  databaseVersion,
  addNote,
  recentNotes,
  allNotes,
  countNotes,
  queueExport,
  recentExports,
  countQueued,
  nextExport,
  finishExport,
  failExport,
  oldExports,
  deleteExport,
};
