// Redis, once the project has one (Settings > Redis on Shipyard).
//
// Shipyard then sets REDIS_URL (and REDIS_HOST, REDIS_PORT, REDIS_PASSWORD).
// It holds 96 MB: use it for caches, sessions and queues, not for records.
// The app works without it, so this example only counts visits there.
import { createClient } from "redis";

const TIMEOUT_MS = 2000;
// One client for the whole app: it keeps its connection and reuses it.
// It does not reconnect by itself: countVisit() connects when it needs to,
// so a Redis that is away costs one warning a visit, not a retry loop.
const client = process.env.REDIS_URL
  ? createClient({ url: process.env.REDIS_URL, socket: { connectTimeout: TIMEOUT_MS, reconnectStrategy: false } })
  : null;

// node-redis also reports a lost connection as an `error` event, and Node
// ends a process whose `error` event has no listener.
client?.on("error", (error: Error) => console.warn(`WARNING Redis connection: ${error.message}`));

// Adds one to the visit counter; null when there is no Redis to ask.
export async function countVisit(): Promise<number | null> {
  if (client === null) return null;
  try {
    if (!client.isOpen) await client.connect();
    return await client.incr("visits");
  } catch (error) {
    console.warn(`WARNING Redis did not answer: ${(error as Error).message}`);
    return null;
  }
}
