// Next.js on Shipyard (App Router, TypeScript): `next build`, then `next start`.
export default function Home() {
  return (
    <main>
      <h1>Next.js on Shipyard</h1>
      <p>
        The database check is at <a href="/db">/db</a>, uploads kept across deploys at{" "}
        <a href="/files">/files</a>.
      </p>
    </main>
  );
}
