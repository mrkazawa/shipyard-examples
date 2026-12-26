// Commands to run by hand or on a schedule, inside the running app.
//
//   node scripts/tasks.mjs seed     Logs > Run a command: adds a few sample notes
//   node scripts/tasks.mjs prune    Tasks > Scheduled tasks, `0 2 * * *` (02:00 WIB):
//                                   removes exports older than a week, and their files
//
// A command has the app's variables, database and files disk, and its
// output shows where it was started. Shipyard stops one after 90 seconds
// (a scheduled task after 10 minutes): longer work belongs in worker.mjs.
import { addNote, close, deleteExport, deleteFile, oldExports } from "./store.mjs";

const KEEP_DAYS = 7;
const SAMPLES = ["Deployed on Shipyard.", "Rows live in the project's database.", "A redeploy keeps them."];

async function seed() {
  for (const body of SAMPLES) await addNote(body);
  console.log(`INFO seed: added ${SAMPLES.length} notes`);
}

async function prune() {
  const old = await oldExports(KEEP_DAYS);
  for (const { id, file } of old) {
    if (file) await deleteFile(file);
    await deleteExport(id);
  }
  console.log(`INFO prune: removed ${old.length} exports older than ${KEEP_DAYS} days`);
}

const COMMANDS = { seed, prune };
const command = COMMANDS[process.argv[2]];
if (command === undefined) {
  console.error(`usage: node scripts/tasks.mjs ${Object.keys(COMMANDS).join("|")}`);
  process.exit(1);
}
try {
  await command();
} finally {
  await close();
}
