// GET /db: one real query on the project's database.
import { databaseVersion } from "../../lib/db";
import { log } from "../../lib/log";

// Asked on every request, not answered once at build time (no database then).
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    return Response.json({ ok: true, version: await databaseVersion() });
  } catch (error) {
    log.error(`the database did not answer: ${(error as Error).message}`);
    return Response.json({ ok: false }, { status: 500 });
  }
}
