// POST /api/exports: the button on /exports. It only queues the work:
// scripts/worker.mjs does it, so this page answers at once.
import { queueExport } from "../../../lib/db";
import { log } from "../../../lib/log";
import { backTo } from "../../../lib/redirect";

export async function POST(): Promise<Response> {
  log.info(`export ${await queueExport()} queued`);
  return backTo("/exports");
}
