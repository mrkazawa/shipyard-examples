// /notes: the notes in the database, and a form that adds one. The form is
// plain HTML posting to app/api/notes/route.ts, so it works without JavaScript.
import { NOTE_LIMIT, notes } from "../../lib/db";

export const metadata = { title: "Notes" };
export const dynamic = "force-dynamic"; // asked on every request: no database during the build

const WRITTEN = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default async function Notes() {
  const saved = await notes();
  return (
    <main>
      <h1>Notes</h1>
      <form method="post" action="/api/notes">
        <input name="body" maxLength={NOTE_LIMIT} required placeholder="A note" /> <button>Add</button>
      </form>
      <ul>
        {saved.map((note) => (
          // React escapes what it renders: a note can't inject HTML.
          <li key={note.id}>
            {note.body} <small>{WRITTEN.format(note.created_at)}</small>
          </li>
        ))}
        {saved.length === 0 && <li>No notes yet.</li>}
      </ul>
    </main>
  );
}
