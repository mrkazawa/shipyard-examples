// /files: what is saved on the project's disk, and a form that uploads one
// more file to app/api/files/route.ts.
import { UPLOADS, savedFiles } from "../../lib/files";

export const metadata = { title: "Files" };
export const dynamic = "force-dynamic"; // the list changes as files are uploaded

export default async function Files() {
  const saved = await savedFiles();
  return (
    <main>
      <h1>Files</h1>
      <p>
        Saved in <code>{UPLOADS}</code>, on the project&apos;s own disk.
      </p>
      <form method="post" action="/api/files" encType="multipart/form-data">
        <input type="file" name="file" required /> <button>Upload</button>
      </form>
      <ul>
        {saved.map(({ name, size }) => (
          <li key={name}>
            <a href={`/files/${name}`}>{name}</a> {`(${size} bytes)`}
          </li>
        ))}
        {saved.length === 0 && <li>No files yet.</li>}
      </ul>
    </main>
  );
}
