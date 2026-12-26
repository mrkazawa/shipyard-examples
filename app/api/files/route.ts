// POST /api/files: the upload form on /files. The file goes to the
// project's own disk (lib/files.ts), the only folder a deploy keeps.
import { MAX_UPLOAD_BYTES, save } from "../../../lib/files";
import { log } from "../../../lib/log";
import { backTo } from "../../../lib/redirect";

const FORM_OVERHEAD_BYTES = 64 * 1024; // the multipart wrapping around the file

function tooLarge(): Response {
  return new Response("the file is larger than 10 MiB", { status: 413 });
}

export async function POST(request: Request): Promise<Response> {
  // Refused before it is read: formData() holds the whole upload in memory.
  const announced = Number(request.headers.get("content-length"));
  if (announced > MAX_UPLOAD_BYTES + FORM_OVERHEAD_BYTES) return tooLarge();
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || !file.name) return new Response("choose a file", { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return tooLarge();
  log.info(`file ${await save(file.name, Buffer.from(await file.arrayBuffer()))} saved`);
  return backTo("/files");
}
