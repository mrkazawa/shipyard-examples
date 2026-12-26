// Commands to run by hand or on a schedule, inside the running app.
// `npm run build` compiles this file to dist/tasks.js, which is what runs:
//
//   node dist/tasks.js seed     Logs > Run a command: adds a few sample notes
//   node dist/tasks.js prune    Tasks > Scheduled tasks, `0 2 * * *` (02:00 WIB):
//                               removes exports older than a week, and their files
//
// A command has the app's variables, database and files disk, and its
// output shows where it was started. Shipyard stops one after 90 seconds
// (a scheduled task after 10 minutes): longer work belongs in worker.ts.
import * as db from "./db";
import * as files from "./files";

const KEEP_DAYS = 7;
const SAMPLES = ["Deployed on Shipyard.", "Rows live in the project's database.", "A redeploy keeps them."];

async function seed(): Promise<void> {
  for (const body of SAMPLES) await db.addNote(body);
  console.log(`INFO seed: added ${SAMPLES.length} notes`);
}

async function prune(): Promise<void> {
  const old = await db.oldExports(KEEP_DAYS);
  for (const { id, file } of old) {
    if (file) files.remove(file);
    await db.deleteExport(id);
  }
  console.log(`INFO prune: removed ${old.length} exports older than ${KEEP_DAYS} days`);
}

const COMMANDS = new Map([
  ["seed", seed],
  ["prune", prune],
]);

async function main(): Promise<void> {
  const command = COMMANDS.get(process.argv[2]);
  if (command === undefined) {
    console.error(`ERROR usage: node dist/tasks.js ${[...COMMANDS.keys()].join("|")}`);
    process.exitCode = 1;
    return;
  }
  await db.migrate();
  await command();
}

// The pool is closed whatever happened: an open one keeps the command
// running until Shipyard stops it.
main()
  .catch((error: Error) => {
    console.error(`ERROR ${error.stack}`);
    process.exitCode = 1;
  })
  .finally(() => db.close());
