// POST /api/notes: the form on /notes. (A page and a route handler can't
// share one path, so the forms post under /api.)
import { addNote } from "../../../lib/db";
import { log } from "../../../lib/log";
import { backTo } from "../../../lib/redirect";

export async function POST(request: Request): Promise<Response> {
  const field = (await request.formData()).get("body");
  const body = typeof field === "string" ? field.trim() : "";
  if (!body) return new Response("write a note", { status: 400 });
  log.info(`note ${await addNote(body)} added`);
  return backTo("/notes");
}
