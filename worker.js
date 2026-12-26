// The background worker: slow work, done outside the web requests.
//
// On Shipyard: Tasks > Background worker, command `node worker.js`.
// It runs beside the web server, in the same container, with the same
// variables, database and files disk; what it prints shows in the Logs tab.
// Shipyard starts it again within a minute of a deploy, a restart or a crash.
const { setTimeout: sleep } = require("node:timers/promises");
const db = require("./db");
const files = require("./files");

const POLL_MS = 2000;
const NEEDS_QUOTES = /[",\r\n]/;

function csvLine(values) {
  const cells = values.map((value) => {
    const text = String(value);
    return NEEDS_QUOTES.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  });
  return `${cells.join(",")}\r\n`;
}

// Writes every note to a CSV file on the files disk; returns its name.
async function exportNotes(exportId) {
  const notes = await db.allNotes();
  const lines = notes.map((note) => csvLine([note.id, note.body, note.created_at]));
  return files.save(`notes-${exportId}.csv`, csvLine(["id", "note", "written at"]) + lines.join(""));
}

// Does the oldest waiting export; false when none waits.
async function workOnce() {
  const exportId = await db.nextExport();
  if (exportId === null) return false;
  let name;
  try {
    name = await exportNotes(exportId);
  } catch (error) {
    // One bad job must not stop the worker.
    console.error(`ERROR export ${exportId} failed: ${error.stack}`);
    await db.failExport(exportId);
    return true;
  }
  await db.finishExport(exportId, name);
  console.log(`INFO export ${exportId} done: ${name}`);
  return true;
}

async function main() {
  await db.migrate();
  console.log(`INFO worker started: looking for exports every ${POLL_MS / 1000} s`);
  for (;;) {
    if (!(await workOnce())) await sleep(POLL_MS);
  }
}

// Only an error ends the loop (the database is away, say): log it, close the
// pool so the process can exit, and let Shipyard start the worker again.
main()
  .catch((error) => {
    console.error(`ERROR worker stopped: ${error.stack}`);
    process.exitCode = 1;
  })
  .finally(() => db.close());
