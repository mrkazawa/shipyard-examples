// GET /files/<name>: one saved file, as a download.
import { readFile } from "node:fs/promises";
import { storedPath } from "../../../lib/files";
import { log } from "../../../lib/log";

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }): Promise<Response> {
  const { name } = await params;
  const path = await storedPath(name);
  if (path === null) {
    log.warning(`no file called ${JSON.stringify(name)}`);
    return new Response("not found", { status: 404 });
  }
  // storedPath() only accepts a safe name, so it can go in the header as it is.
  return new Response(await readFile(path), {
    headers: { "Content-Disposition": `attachment; filename="${name}"`, "Content-Type": "application/octet-stream" },
  });
}
