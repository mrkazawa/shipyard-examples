// The background worker: slow work, done outside the web requests.
//
// On Shipyard: Tasks > Background worker, command `node scripts/worker.mjs`.
// It runs beside the web server, in the same container, with the same
// variables, database and files disk; what it prints shows in the Logs tab.
// Shipyard starts it again within a minute of a deploy, a restart or a crash.
import { setTimeout as sleep } from "node:timers/promises";
import { allNotes, failExport, finishExport, nextExport, saveFile } from "./store.mjs";

const POLL_MS = 2000;
const NEEDS_QUOTES = /[",\r\n]/;

/** One line of a CSV file: a value with a comma, a quote or a line break is quoted. */
function csvLine(values) {
  const cells = values.map(String).map((cell) => (NEEDS_QUOTES.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell));
  return `${cells.join(",")}\r\n`;
}

/** Writes every note to a CSV file on the files disk; returns its name. */
async function exportNotes(exportId) {
  const notes = await allNotes();
  const lines = notes.map(({ id, body, created_at }) => csvLine([id, body, created_at.toISOString()]));
  const name = `notes-${exportId}.csv`;
  await saveFile(name, csvLine(["id", "note", "written at"]) + lines.join(""));
  return name;
}

/** Does the oldest waiting export; false when none waits. */
async function workOnce() {
  const exportId = await nextExport();
  if (exportId === null) return false;
  try {
    const name = await exportNotes(exportId);
    await finishExport(exportId, name);
    console.log(`INFO export ${exportId} done: ${name}`);
  } catch (error) {
    // One bad job must not stop the worker.
    console.error(`ERROR export ${exportId} failed: ${error.stack}`);
    await failExport(exportId);
  }
  return true;
}

console.log(`INFO worker started: looking for exports every ${POLL_MS / 1000} s`);
while (true) {
  if (!(await workOnce())) await sleep(POLL_MS);
}
