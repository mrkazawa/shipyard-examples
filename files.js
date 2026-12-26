// Files the app keeps across deploys, such as uploads.
//
// Shipyard gives each project its own disk and mounts it at the folder in
// SHIPYARD_FILES_DIR (/data). Only that folder survives a deploy: anything
// written anywhere else is gone when the app is rebuilt from git. Run
// locally, the files go to ./data instead.
const fs = require("node:fs");
const path = require("node:path");

const UPLOADS = path.resolve(process.env.SHIPYARD_FILES_DIR || "data", "uploads");
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB a file; the whole disk is 1 GiB
const NAME_LIMIT = 100;
const UNSAFE = /[^A-Za-z0-9._-]/g;
const LEADING_DOTS = /^\.+/;

// The uploaded name, reduced to one that stays inside UPLOADS: no folders,
// no leading dot, only letters, digits, '.', '_' and '-'.
function safeName(name) {
  const cleaned = path.basename(name).replace(UNSAFE, "_").replace(LEADING_DOTS, "").slice(0, NAME_LIMIT);
  return cleaned || "upload";
}

// Writes the file into UPLOADS; returns the name it was saved under.
function save(name, data) {
  fs.mkdirSync(UPLOADS, { recursive: true });
  const saved = safeName(name);
  fs.writeFileSync(path.join(UPLOADS, saved), data);
  return saved;
}

// Each saved file's name and size in bytes.
function savedFiles() {
  if (!fs.existsSync(UPLOADS)) return [];
  return fs
    .readdirSync(UPLOADS, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => ({ name: entry.name, size: fs.statSync(path.join(UPLOADS, entry.name)).size }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// The saved file called `name`, or null: never a path outside UPLOADS.
function storedPath(name) {
  if (name !== safeName(name)) return null;
  const file = path.join(UPLOADS, name);
  return fs.existsSync(file) && fs.statSync(file).isFile() ? file : null;
}

function remove(name) {
  const file = storedPath(name);
  if (file !== null) fs.unlinkSync(file);
}

module.exports = { UPLOADS, MAX_UPLOAD_BYTES, save, savedFiles, storedPath, remove };
