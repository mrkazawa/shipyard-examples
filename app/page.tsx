// Next.js on Shipyard (App Router, TypeScript): `next build`, then `next start`.
// The home page: what the project has, each line a live answer from it.
import Link from "next/link";
import { countVisit } from "../lib/cache";
import { countNotes, countQueued } from "../lib/db";
import { savedFiles } from "../lib/files";

// Rendered on every request, not once at build time: there is no database
// during the build, and the answers change.
export const dynamic = "force-dynamic";

export default async function Home() {
  // Your own variable: set GREETING in the Variables tab, then Restart.
  const greeting = process.env.GREETING ?? "Hello from Next.js.";
  const [notes, files, queued, visits] = await Promise.all([countNotes(), savedFiles(), countQueued(), countVisit()]);
  const redis = visits === null ? "not added (Settings > Redis, then Restart)" : `opened ${visits} times`;
  return (
    <main>
      <h1>Next.js on Shipyard</h1>
      <p>{greeting}</p>
      <ul>
        <li>
          Database: <Link href="/notes">{`${notes} notes`}</Link> (<a href="/db">/db</a> checks it)
        </li>
        <li>
          Files kept across deploys: <Link href="/files">{`${files.length} files`}</Link>
        </li>
        <li>
          Background worker: <Link href="/exports">{`${queued} exports waiting`}</Link>
        </li>
        <li>{`Redis: ${redis}`}</li>
        <li>
          Health check: <a href="/up">/up</a>
        </li>
      </ul>
    </main>
  );
}
