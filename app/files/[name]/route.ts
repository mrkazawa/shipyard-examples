// GET /files/<name>: one saved file, as a download.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { UPLOADS, safeName } from "../../../lib/files";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }): Promise<Response> {
  const { name } = await params;
  const file = join(UPLOADS, name);
  if (name !== safeName(name) || !existsSync(file)) return new Response("not found", { status: 404 });
  return new Response(await readFile(file), {
    headers: { "Content-Disposition": `attachment; filename="${name}"`, "Content-Type": "application/octet-stream" },
  });
}
