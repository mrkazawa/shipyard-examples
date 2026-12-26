// Commands to run by hand or on a schedule, inside the running app.
//
//   node tasks.js seed     Logs > Run a command: adds a few sample notes
//   node tasks.js prune    Tasks > Scheduled tasks, `0 2 * * *` (02:00 WIB):
//                          removes exports older than a week, and their files
//
// A command has the app's variables, database and files disk, and its
// output shows where it was started. Shipyard stops one after 90 seconds
// (a scheduled task after 10 minutes): longer work belongs in worker.js.
const db = require("./db");
const files = require("./files");

const KEEP_DAYS = 7;
const SAMPLES = ["Deployed on Shipyard.", "Rows live in the project's database.", "A redeploy keeps them."];

async function seed() {
  for (const body of SAMPLES) await db.addNote(body);
  console.log(`INFO seed: added ${SAMPLES.length} notes`);
}

async function prune() {
  const old = await db.oldExports(KEEP_DAYS);
  for (const { id, file } of old) {
    if (file) files.remove(file);
    await db.deleteExport(id);
  }
  console.log(`INFO prune: removed ${old.length} exports older than ${KEEP_DAYS} days`);
}

const COMMANDS = { seed, prune };

async function main() {
  const command = Object.hasOwn(COMMANDS, process.argv[2]) ? COMMANDS[process.argv[2]] : null;
  if (command === null) {
    console.error(`usage: node tasks.js ${Object.keys(COMMANDS).join("|")}`);
    process.exitCode = 1;
    return;
  }
  await db.migrate();
  await command();
}

// The pool is closed whatever happened: an open one keeps the command
// running until Shipyard stops it.
main()
  .catch((error) => {
    console.error(`ERROR ${error.stack}`);
    process.exitCode = 1;
  })
  .finally(() => db.close());
