// Redis, once the project has one (Settings > Redis on Shipyard).
//
// Shipyard then sets REDIS_URL (and REDIS_HOST, REDIS_PORT, REDIS_PASSWORD).
// It holds 96 MB: use it for caches, sessions and queues, not for records.
// The app works without it, so this example only counts visits there.
import { createClient } from "redis";
import { log } from "./log";

const TIMEOUT_MS = 2000;
type Client = ReturnType<typeof clientFor>;

function clientFor(url: string) {
  // No reconnecting in the background: countVisit() connects again on the
  // next visit, so a Redis that is away costs one log line a visit, not a stream.
  const client = createClient({ url, socket: { connectTimeout: TIMEOUT_MS, reconnectStrategy: false } });
  // node-redis reports a broken connection twice: as this event and as a
  // rejected call. countVisit() logs the rejection; the listener is here
  // because an "error" event nobody listens to stops the server.
  client.on("error", () => {});
  return client;
}

// One client for the whole server, kept on globalThis for the same reason
// as the database pool (lib/db.ts): `next dev` reloads this file.
const shared = globalThis as typeof globalThis & { redisClient?: Client };
if (process.env.REDIS_URL) shared.redisClient ??= clientFor(process.env.REDIS_URL);
const client = shared.redisClient ?? null;

/** Adds one to the visit counter; null when there is no Redis to ask. */
export async function countVisit(): Promise<number | null> {
  if (client === null) return null;
  try {
    if (!client.isOpen) await client.connect();
    return await client.incr("visits");
  } catch (error) {
    log.warning(`Redis did not answer: ${(error as Error).message}`);
    return null;
  }
}
