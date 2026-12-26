// What the server does once, at its start: instrumentation.ts calls it.
import { migrate } from "./db";
import { log } from "./log";

export async function createTables(): Promise<void> {
  try {
    await migrate();
  } catch (error) {
    // Left alone, Next would stay up and answer 500 to every request until
    // its next restart. Stopping instead fails the start, as a server that
    // can't reach its database should.
    log.error(`the tables could not be made: ${(error as Error).message}`);
    process.exit(1);
  }
}
