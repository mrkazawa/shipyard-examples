// Files the app keeps across deploys, such as uploads. Shipyard gives each
// project its own disk and mounts it at SHIPYARD_FILES_DIR (/data). Only that
// folder survives a deploy: anything written anywhere else is gone when the
// app is rebuilt from git. Run locally, the files go to ./data instead.
// Server code only (route handlers): the browser has no disk.
import { existsSync, readdirSync, statSync } from "node:fs";
import { basename, join } from "node:path";

export const UPLOADS = join(process.env.SHIPYARD_FILES_DIR || "data", "uploads");
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB a file; the whole disk is 1 GiB
const NAME_LIMIT = 100;

// The uploaded name, reduced to one that stays inside UPLOADS: no folders,
// no leading dot, only letters, digits, '.', '_' and '-'.
export function safeName(name: string): string {
  const cleaned = basename(name).replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, NAME_LIMIT);
  return cleaned || "upload";
}

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function savedFiles(): { name: string; size: number }[] {
  if (!existsSync(UPLOADS)) return [];
  return readdirSync(UPLOADS, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => ({ name: entry.name, size: statSync(join(UPLOADS, entry.name)).size }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
