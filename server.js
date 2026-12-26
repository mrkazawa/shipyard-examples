// Express on Shipyard: `npm start` runs this file (`node server.js`).
//
// Each route shows one thing a Shipyard project has; README.md lists them.
const express = require("express");
const multer = require("multer");
const cache = require("./cache");
const db = require("./db");
const files = require("./files");
const pages = require("./pages");

const DEFAULT_PORT = 3000;
const SEE_OTHER = 303; // after a form post: the browser then GETs the page
const SERVER_ERROR = 500;

const app = express();
app.use(express.urlencoded({ extended: false })); // reads a posted form into req.body
// The upload is held in memory until files.save() writes it; larger than the limit: HTTP 413.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: files.MAX_UPLOAD_BYTES } });

app.get("/", async (req, res) => {
  // Your own variable: set GREETING in the Variables tab, then Restart.
  const greeting = process.env.GREETING || "Hello from Express.";
  const counts = {
    notes: await db.countNotes(),
    files: files.savedFiles().length,
    queued: await db.countQueued(),
  };
  res.send(pages.homePage("Express on Shipyard", greeting, counts, await cache.countVisit()));
});

// The health check (Settings > Health check: /up): quick, and no database,
// so a slow query never makes Shipyard restart the app.
app.get("/up", (req, res) => res.send("ok"));

app.get("/db", async (req, res) => {
  res.json({ ok: true, version: await db.databaseVersion() });
});

app.get("/notes", async (req, res) => {
  res.send(pages.notesPage(await db.recentNotes()));
});

app.post("/notes", async (req, res) => {
  const body = String(req.body?.body ?? "").trim();
  if (!body) return res.status(400).send("write a note");
  // What the app prints is the Logs tab, kept 14 days; a level colours the line.
  console.log(`INFO note ${await db.addNote(body)} added`);
  res.redirect(SEE_OTHER, "/notes");
});

app.get("/files", (req, res) => res.send(pages.filesPage()));

app.post("/files", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).send("choose a file");
  console.log(`INFO file ${files.save(req.file.originalname, req.file.buffer)} saved`);
  res.redirect(SEE_OTHER, "/files");
});

app.get("/files/:name", (req, res) => {
  const file = files.storedPath(req.params.name);
  if (file === null) {
    console.warn(`WARNING no file called ${JSON.stringify(req.params.name)}`);
    return res.sendStatus(404);
  }
  res.download(file);
});

app.get("/exports", async (req, res) => {
  res.send(pages.exportsPage(await db.recentExports()));
});

// Only queues the work: worker.js does it, so this page answers at once.
app.post("/exports", async (req, res) => {
  console.log(`INFO export ${await db.queueExport()} queued`);
  res.redirect(SEE_OTHER, "/exports");
});

// multer refuses a file over the limit, and express.urlencoded a form it
// can't read (it sets .status): those are the visitor's mistakes, not the app's.
function statusOf(error) {
  if (error instanceof multer.MulterError) return error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  return error.status || SERVER_ERROR;
}

// Express sends here whatever a route throws, and the rejection of an async
// route: that request fails, and the app keeps running.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = statusOf(error);
  if (status < SERVER_ERROR) return res.status(status).send(error.message);
  console.error(`ERROR ${req.method} ${req.path}: ${error.stack}`);
  res.status(status).send("Something went wrong: the Logs tab says what.");
});

async function main() {
  await db.migrate(); // at every start, before the first request: the tables exist from then on
  const port = Number(process.env.PORT) || DEFAULT_PORT;
  // 0.0.0.0, not localhost: Shipyard's router reaches the app from outside its container.
  app.listen(port, "0.0.0.0", () => console.log(`INFO listening on port ${port}`));
}

main().catch((error) => {
  console.error(`ERROR the app did not start: ${error.stack}`);
  process.exit(1);
});
