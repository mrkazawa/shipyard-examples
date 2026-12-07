// Files the app keeps across deploys, such as uploads. Shipyard gives each
// project its own disk and mounts it at SHIPYARD_FILES_DIR (/data). Only that
// folder survives a deploy: anything written anywhere else is gone when the
// app is rebuilt from git. Run locally, the files go to ./data instead.
const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const multer = require("multer");

const UPLOADS = path.join(process.env.SHIPYARD_FILES_DIR || "data", "uploads");
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB a file; the whole disk is 1 GiB
const NAME_LIMIT = 100;

// The uploaded name, reduced to one that stays inside UPLOADS: no folders,
// no leading dot, only letters, digits, '.', '_' and '-'.
function safeName(name) {
  const cleaned = path.basename(name).replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, NAME_LIMIT);
  return cleaned || "upload";
}

function savedFiles() {
  if (!fs.existsSync(UPLOADS)) return [];
  return fs
    .readdirSync(UPLOADS, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => ({ name: entry.name, size: fs.statSync(path.join(UPLOADS, entry.name)).size }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function filesPage() {
  const rows = savedFiles()
    .map(({ name, size }) => `<li><a href='/files/${escapeHtml(name)}'>${escapeHtml(name)}</a> (${size} bytes)</li>`)
    .join("");
  return (
    "<h1>Files on Shipyard</h1>" +
    `<p>Saved in <code>${escapeHtml(UPLOADS)}</code>, on the project's own disk: kept across deploys.</p>` +
    "<form method='post' action='/files' enctype='multipart/form-data'>" +
    "<input type='file' name='file' required> <button>Upload</button></form>" +
    `<ul>${rows || "<li>No files yet.</li>"}</ul>`
  );
}

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES } });
const router = express.Router();

router.get("/files", (req, res) => res.send(filesPage()));

router.post("/files", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).send("choose a file");
  fs.mkdirSync(UPLOADS, { recursive: true });
  fs.writeFileSync(path.join(UPLOADS, safeName(req.file.originalname)), req.file.buffer);
  res.redirect(303, "/files");
});

router.get("/files/:name", (req, res) => {
  const name = req.params.name;
  const file = path.join(UPLOADS, name);
  if (name !== safeName(name) || !fs.existsSync(file)) return res.sendStatus(404);
  res.download(path.resolve(file));
});

// multer refuses a file over the limit with an error; answer it as 413, not 500.
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).send("the file is larger than 10 MiB");
  }
  next(error);
});

module.exports = { router };
