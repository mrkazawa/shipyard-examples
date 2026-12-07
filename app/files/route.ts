// GET /files: the upload form and the files saved so far. POST /files: one
// more file, from the form. They live on the project's own disk (lib/files.ts).
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { MAX_UPLOAD_BYTES, UPLOADS, escapeHtml, safeName, savedFiles } from "../../lib/files";

// Asked on every request: the list changes as files are uploaded.
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const rows = savedFiles()
    .map(({ name, size }) => `<li><a href='/files/${escapeHtml(name)}'>${escapeHtml(name)}</a> (${size} bytes)</li>`)
    .join("");
  const page =
    "<h1>Files on Shipyard</h1>" +
    `<p>Saved in <code>${escapeHtml(UPLOADS)}</code>, on the project's own disk: kept across deploys.</p>` +
    "<form method='post' action='/files' enctype='multipart/form-data'>" +
    "<input type='file' name='file' required> <button>Upload</button></form>" +
    `<ul>${rows || "<li>No files yet.</li>"}</ul>`;
  return new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function POST(request: Request): Promise<Response> {
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || !file.name) return new Response("choose a file", { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return new Response("the file is larger than 10 MiB", { status: 413 });
  await mkdir(UPLOADS, { recursive: true });
  await writeFile(join(UPLOADS, safeName(file.name)), Buffer.from(await file.arrayBuffer()));
  return Response.redirect(new URL("/files", process.env.APP_URL || request.url), 303);
}
