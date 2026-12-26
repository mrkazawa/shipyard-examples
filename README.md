# Next.js on Shipyard

A small notes app (App Router, TypeScript) that uses everything a Shipyard
project has. Deploy it with the **Node.js** runtime, then open the file
named beside each feature.

| A project has | On Shipyard | In this example |
|---|---|---|
| An HTTPS address, and a deploy on every push | the project's header | `package.json`: `next build`, then `next start` on `$PORT` |
| A database (MariaDB) | Overview, Open in Adminer | `lib/db.ts`; `/notes`, `/db` |
| Files kept across deploys | Overview | `lib/files.ts`; `/files` |
| Your own variables | Variables | `GREETING`, read in `app/page.tsx` |
| A health check | Settings > Health check | `/up` in `app/up/route.ts` |
| Logs, kept 14 days | Logs | the `log.info(...)` lines (`lib/log.ts`) |
| A command, run once | Logs > Run a command | `node scripts/tasks.mjs seed` |
| A command on a schedule | Tasks > Scheduled tasks | `node scripts/tasks.mjs prune` |
| A background worker | Tasks > Background worker | `node scripts/worker.mjs`; `/exports` |
| Redis | Settings > Redis | `lib/cache.ts`: the visit counter on `/` |

## Try each one

After the first deploy, open the app's address. Its home page shows a live
answer from each feature.

1. **Database.** Add a note at `/notes`. Overview > Open in Adminer shows
   it in the `notes` table. The app made the table itself at its start
   (`instrumentation.ts`).
2. **Files.** Upload one at `/files`, press Redeploy, and it is still
   there: `lib/files.ts` saves in `SHIPYARD_FILES_DIR`, the only folder a
   deploy keeps.
3. **Variables.** Add `GREETING=Halo!` in Variables, Save, then Restart.
   The home page says it.
4. **Health check.** Set Settings > Health check to `/up`. Shipyard asks
   that path before a new version takes over, and restarts an app that
   stops answering it, so it does no slow work.
5. **Run a command.** Logs > Run a command: `node scripts/tasks.mjs seed`
   adds three notes and prints what it did.
6. **Worker.** Press Export the notes at `/exports`: it stays `queued`.
   Save `node scripts/worker.mjs` in Tasks > Background worker; within a
   minute the export is `done` and its CSV is on `/files`. The worker's
   lines are in Logs.
7. **Scheduled task.** Tasks > Scheduled tasks: `node scripts/tasks.mjs prune`,
   every day at 02:00 (`0 2 * * *`, Jakarta time), removes exports older
   than a week.
8. **Redis.** Settings > Add Redis, then Restart. The home page counts
   its visits in it (`REDIS_URL`).

Deployments lists every build, with Roll back on the last three. A commit
that doesn't build, or doesn't start, never replaces the version that runs.

## Limits to design for

| | Default |
|---|---|
| CPU | 1 |
| Memory | 1 GiB: an app that takes more is restarted |
| Database | 1 GiB, 20 connections at once |
| Files disk | 1 GiB; `lib/files.ts` takes 10 MiB a file |
| Redis | 96 MB; not backed up |
| Requests | 200 a second, then HTTP 429 |
| A command | 90 seconds; a scheduled task 10 minutes |
| Scheduled tasks | 5, at most once a minute |
| Worker | one command per project |

## Files

```
app/layout.tsx            the HTML shell every page shares, with the navigation
app/page.tsx              the home page: a live answer from each feature
app/notes/page.tsx        /notes, /files, /exports: server components, each with
app/files/page.tsx          a plain <form method="post">
app/exports/page.tsx
app/api/notes/route.ts    where those forms post: each saves, then redirects
app/api/files/route.ts      back to its page (303)
app/api/exports/route.ts
app/files/[name]/route.ts GET /files/<name>: one saved file, as a download
app/up/route.ts           GET /up: the health check
app/db/route.ts           GET /db: one query on the database
app/globals.css           the pages' few styles
instrumentation.ts        runs once at the server's start: creates the tables
lib/db.ts                 the database: a small pool from DATABASE_URL, the queries
lib/files.ts              uploads, saved in SHIPYARD_FILES_DIR
lib/cache.ts              Redis through REDIS_URL, when the project has one
lib/log.ts                one line per event, with a level
lib/redirect.ts           the redirect after a form post
lib/startup.ts            what instrumentation.ts runs, under Node only
scripts/worker.mjs        the background worker: writes each queued export
scripts/tasks.mjs         the commands: seed, prune
scripts/store.mjs         the queries and file paths those two share
package.json              the build and start scripts; every package, pinned
package-lock.json         the exact version of every package; Shipyard installs from it
tsconfig.json             TypeScript settings Next.js expects
.gitignore                keeps node_modules, .next and local uploads out of git
```

## What Shipyard needs

- `"build": "next build"`, and a start script that listens on Shipyard's
  port and on every address: `next start -p ${PORT:-3000} -H 0.0.0.0`.
- The lock file committed.
- The database and the files disk only in server code (server components,
  route handlers), and those pages marked `dynamic = "force-dynamic"`:
  there is no database during the build.
- A page and a route handler can't share one path, so the forms post to
  `/api/...` and are sent back to their page.
- The worker and the commands run with plain Node, outside Next, so they
  are `.mjs` files that can't import the TypeScript in `lib/`:
  `scripts/store.mjs` holds the few queries they need. What they import
  (`mysql2`) is in `dependencies`, not `devDependencies`.
- Node version: the current LTS unless `package.json` has `engines.node` or
  the repository has `.nvmrc` / `.node-version` (22, 24 or 26).

Shipyard sets these, and the app only reads them:

| Variable | Holds |
|---|---|
| `PORT` | the port to listen on |
| `APP_URL` | the app's own address |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DATABASE_URL` | the project's database |
| `SHIPYARD_FILES_DIR` | the folder kept across deploys (`/data`) |
| `REDIS_URL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | the project's Redis, once added |

## Run it locally

```bash
npm ci
npm run build
npm start                       # http://127.0.0.1:3000  (or `npx next dev` while editing)
node scripts/worker.mjs         # in a second terminal
```

It needs a MySQL or MariaDB server:
`export DATABASE_URL=mysql://user:password@127.0.0.1:3306/app` first.
Without `REDIS_URL` the visit counter is off, and uploads go to `./data`.
