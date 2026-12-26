// Files the app keeps across deploys, such as uploads.
//
// Shipyard gives each project its own disk and mounts it at the folder in
// SHIPYARD_FILES_DIR (/data). Only that folder survives a deploy: anything
// written anywhere else is gone when the app is rebuilt from git. Run
// locally, the files go to ./data instead.
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

export const UPLOADS = resolve(process.env.SHIPYARD_FILES_DIR || "data", "uploads");
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB a file; the whole disk is 1 GiB
const NAME_LIMIT = 100;
const UNSAFE = /[^A-Za-z0-9._-]/g;
const LEADING_DOTS = /^\.+/;

export interface SavedFile {
  name: string;
  size: number; // bytes
}

// The uploaded name, reduced to one that stays inside UPLOADS: no folders,
// no leading dot, only letters, digits, '.', '_' and '-'.
function safeName(name: string): string {
  const cleaned = basename(name).replace(UNSAFE, "_").replace(LEADING_DOTS, "").slice(0, NAME_LIMIT);
  return cleaned || "upload";
}

// Writes the file into UPLOADS; returns the name it was saved under.
export function save(name: string, data: Buffer | string): string {
  mkdirSync(UPLOADS, { recursive: true });
  const saved = safeName(name);
  writeFileSync(join(UPLOADS, saved), data);
  return saved;
}

export function savedFiles(): SavedFile[] {
  if (!existsSync(UPLOADS)) return [];
  return readdirSync(UPLOADS, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => ({ name: entry.name, size: statSync(join(UPLOADS, entry.name)).size }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// The saved file called `name`, or null: never a path outside UPLOADS.
export function storedPath(name: string): string | null {
  if (name !== safeName(name)) return null;
  const file = join(UPLOADS, name);
  return existsSync(file) && statSync(file).isFile() ? file : null;
}

export function remove(name: string): void {
  const file = storedPath(name);
  if (file !== null) unlinkSync(file);
}
