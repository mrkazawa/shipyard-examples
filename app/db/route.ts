// GET /db: one real query through DATABASE_URL, which Shipyard injects.
// It runs on the server only; the browser never sees the credentials.
import mysql, { RowDataPacket } from "mysql2/promise";

// Asked on every request, not rendered once at build time (no database then).
export const dynamic = "force-dynamic";

const pool = mysql.createPool(process.env.DATABASE_URL ?? "");

export async function GET(): Promise<Response> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>("SELECT VERSION() AS version");
    return Response.json({ ok: true, version: rows[0].version });
  } catch (error) {
    return Response.json({ ok: false, error: (error as Error).message }, { status: 500 });
  }
}
