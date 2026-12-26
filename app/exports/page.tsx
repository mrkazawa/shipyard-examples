// /exports: the exports asked for so far, and a button that queues one
// (app/api/exports/route.ts). scripts/worker.mjs does the work.
import { exports } from "../../lib/db";

export const metadata = { title: "Exports" };
export const dynamic = "force-dynamic"; // asked on every request: no database during the build

export default async function Exports() {
  const made = await exports();
  return (
    <main>
      <h1>Exports</h1>
      <p>The worker writes the notes to a CSV file. Without one, exports stay queued.</p>
      <form method="post" action="/api/exports">
        <button>Export the notes</button>
      </form>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Status</th>
            <th>File</th>
          </tr>
        </thead>
        <tbody>
          {made.map(({ id, status, file }) => (
            <tr key={id}>
              <td>{id}</td>
              <td>{status}</td>
              <td>{file && <a href={`/files/${file}`}>{file}</a>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
