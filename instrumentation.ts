// Next calls register() once, when the server starts (`next start`), before
// it answers any request: the place to create the tables, so they exist
// from the first visit on and show in Adminer right after a deploy.
export async function register(): Promise<void> {
  // Next also compiles this file for its edge runtime, which has no TCP
  // sockets and no process to stop: the work is in a file loaded only under Node.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { createTables } = await import("./lib/startup");
    await createTables();
  }
}
