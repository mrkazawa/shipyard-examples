// Files the app keeps across deploys, such as uploads. Shipyard gives each
// project its own disk and mounts it at the folder in SHIPYARD_FILES_DIR
// (/data). Only that folder survives a deploy: anything written anywhere
// else is gone when the app is rebuilt from git. Run locally, the files go
// to ./data instead. Server code only: the browser has no disk.
import { existsSync } from "node:fs";
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";

export const UPLOADS = join(process.env.SHIPYARD_FILES_DIR || "data", "uploads");
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB a file; the whole disk is 1 GiB
const NAME_LIMIT = 100;
const UNSAFE = /[^A-Za-z0-9._-]/g;
const LEADING_DOTS = /^\.+/;

export type SavedFile = { name: string; size: number };

/** The uploaded name, reduced to one that stays inside UPLOADS: no folders,
 * no leading dot, only letters, digits, '.', '_' and '-'. */
export function safeName(name: string): string {
  const cleaned = basename(name).replace(UNSAFE, "_").replace(LEADING_DOTS, "").slice(0, NAME_LIMIT);
  return cleaned || "upload";
}

/** Writes the file into UPLOADS; returns the name it was saved under. */
export async function save(name: string, data: Uint8Array): Promise<string> {
  await mkdir(UPLOADS, { recursive: true });
  const saved = safeName(name);
  await writeFile(join(UPLOADS, saved), data);
  return saved;
}

/** Each saved file's name and size in bytes. */
export async function savedFiles(): Promise<SavedFile[]> {
  if (!existsSync(UPLOADS)) return [];
  const entries = await readdir(UPLOADS, { withFileTypes: true });
  const names = entries.filter((entry) => entry.isFile()).map((entry) => entry.name).sort();
  return Promise.all(names.map(async (name) => ({ name, size: (await stat(join(UPLOADS, name))).size })));
}

/** The saved file called `name`, or null: never a path outside UPLOADS. */
export async function storedPath(name: string): Promise<string | null> {
  if (name !== safeName(name)) return null;
  const path = join(UPLOADS, name);
  const found = await stat(path).catch(() => null); // a missing file is an answer here, not an error
  return found?.isFile() ? path : null;
}
