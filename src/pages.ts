// The example's pages, as plain HTML. Everything shown is escaped.
import type { Export, Note } from "./db";
import { UPLOADS, savedFiles } from "./files";

const STYLE =
  "body{font:16px/1.5 system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem}" +
  "nav a{margin-right:1rem}td,th{text-align:left;padding:.2rem 1rem .2rem 0}";
const NAV =
  "<nav><a href='/'>Home</a><a href='/notes'>Notes</a><a href='/files'>Files</a><a href='/exports'>Exports</a></nav>";
const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const MINUTES = "2026-01-31 09:30".length; // how much of created_at a page shows

export interface Counts {
  notes: number;
  files: number;
  queued: number;
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ENTITIES[character]);
}

function layout(title: string, body: string): string {
  return (
    `<!doctype html><html lang='en'><meta charset='utf-8'><title>${escapeHtml(title)}</title>` +
    `<meta name='viewport' content='width=device-width,initial-scale=1'><style>${STYLE}</style>` +
    `${NAV}<h1>${escapeHtml(title)}</h1>${body}</html>`
  );
}

// What the project has, each line a live answer from it.
export function homePage(title: string, greeting: string, counts: Counts, visits: number | null): string {
  const redis = visits === null ? "not added (Settings > Redis, then Restart)" : `opened ${visits} times`;
  return layout(
    title,
    `<p>${escapeHtml(greeting)}</p><ul>` +
      `<li>Database: <a href='/notes'>${counts.notes} notes</a> (<a href='/db'>/db</a> checks it)</li>` +
      `<li>Files kept across deploys: <a href='/files'>${counts.files} files</a></li>` +
      `<li>Background worker: <a href='/exports'>${counts.queued} exports waiting</a></li>` +
      `<li>Redis: ${redis}</li>` +
      "<li>Health check: <a href='/up'>/up</a></li></ul>",
  );
}

export function notesPage(saved: Note[]): string {
  const items = saved
    .map((note) => `<li>${escapeHtml(note.body)} <small>${escapeHtml(note.created_at.slice(0, MINUTES))}</small></li>`)
    .join("");
  return layout(
    "Notes",
    "<form method='post' action='/notes'>" +
      "<input name='body' maxlength='280' required placeholder='A note'> <button>Add</button></form>" +
      `<ul>${items || "<li>No notes yet.</li>"}</ul>`,
  );
}

export function filesPage(): string {
  const items = savedFiles()
    .map(({ name, size }) => `<li><a href='/files/${escapeHtml(name)}'>${escapeHtml(name)}</a> (${size} bytes)</li>`)
    .join("");
  return layout(
    "Files",
    `<p>Saved in <code>${escapeHtml(UPLOADS)}</code>, on the project's own disk.</p>` +
      "<form method='post' action='/files' enctype='multipart/form-data'>" +
      "<input type='file' name='file' required> <button>Upload</button></form>" +
      `<ul>${items || "<li>No files yet.</li>"}</ul>`,
  );
}

function exportRow({ id, status, file }: Export): string {
  const link = file ? `<a href='/files/${escapeHtml(file)}'>${escapeHtml(file)}</a>` : "";
  return `<tr><td>${id}</td><td>${escapeHtml(status)}</td><td>${link}</td></tr>`;
}

export function exportsPage(made: Export[]): string {
  return layout(
    "Exports",
    "<p>The worker writes the notes to a CSV file. Without one, exports stay queued.</p>" +
      "<form method='post' action='/exports'><button>Export the notes</button></form>" +
      `<table><tr><th>#</th><th>Status</th><th>File</th></tr>${made.map(exportRow).join("")}</table>`,
  );
}
