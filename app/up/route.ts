// GET /up: the health check (Settings > Health check: /up). Quick, and no
// database, so a slow query never makes Shipyard restart the app.
export function GET(): Response {
  return new Response("ok");
}
