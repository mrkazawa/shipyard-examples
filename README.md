# NestJS on Shipyard

A small notes app that uses everything a Shipyard project has. Deploy it
with the **Node.js** runtime, then open the file named beside each feature.

| A project has | On Shipyard | In this example |
|---|---|---|
| An HTTPS address, and a deploy on every push | the project's header | `src/main.ts`: `AppController`, served on `$PORT` |
| A database (MariaDB) | Overview, Open in Adminer | `src/db.ts`; `/notes`, `/db` |
| Files kept across deploys | Overview | `src/files.ts`; `/files` |
| Your own variables | Variables | `GREETING`, read in `src/main.ts` |
| A health check | Settings > Health check | `/up` in `src/main.ts` |
| Logs, kept 14 days | Logs | the `console.log("INFO ...")` lines |
| A command, run once | Logs > Run a command | `node dist/tasks.js seed` |
| A command on a schedule | Tasks > Scheduled tasks | `node dist/tasks.js prune` |
| A background worker | Tasks > Background worker | `node dist/worker.js`; `/exports` |
| Redis | Settings > Redis | `src/cache.ts`: the visit counter on `/` |

The commands name files in `dist/`: Node can't run `src/*.ts` directly,
so Shipyard's build compiles them (`npm run build`), `src/worker.ts` to
`dist/worker.js` and `src/tasks.ts` to `dist/tasks.js`.

## Try each one

After the first deploy, open the app's address. Its home page shows a live
answer from each feature.

1. **Database.** Add a note at `/notes`. Overview > Open in Adminer shows
   it in the `notes` table. The app made the table itself at its start
   (`db.migrate()`).
2. **Files.** Upload one at `/files`, press Redeploy, and it is still
   there: `src/files.ts` saves in `SHIPYARD_FILES_DIR`, the only folder a
   deploy keeps.
3. **Variables.** Add `GREETING=Halo!` in Variables, Save, then Restart.
   The home page says it.
4. **Health check.** Set Settings > Health check to `/up`. Shipyard asks
   that path before a new version takes over, and restarts an app that
   stops answering it, so it does no slow work.
5. **Run a command.** Logs > Run a command: `node dist/tasks.js seed` adds
   three notes and prints what it did.
6. **Worker.** Press Export the notes at `/exports`: it stays `queued`.
   Save `node dist/worker.js` in Tasks > Background worker; within a minute
   the export is `done` and its CSV is on `/files`. The worker's lines
   are in Logs.
7. **Scheduled task.** Tasks > Scheduled tasks: `node dist/tasks.js prune`,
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
| Database | 1 GiB, 20 connections at once; `src/db.ts` keeps a pool of 3 |
| Files disk | 1 GiB; `src/files.ts` takes 10 MiB a file |
| Redis | 96 MB; not backed up |
| Requests | 200 a second, then HTTP 429 |
| A command | 90 seconds; a scheduled task 10 minutes |
| Scheduled tasks | 5, at most once a minute |
| Worker | one command per project |

## Files

```
src/main.ts        the routes (`AppController`), the module, and the start; listens on $PORT, 0.0.0.0
src/db.ts          the database: a small pool from DATABASE_URL, creates the tables
src/files.ts       uploads, saved in SHIPYARD_FILES_DIR
src/cache.ts       Redis through REDIS_URL, when the project has one
src/worker.ts      the background worker: writes each queued export
src/tasks.ts       the commands: seed, prune
src/pages.ts       the HTML of each page
package.json       build (tsc) and start (node dist/main.js) scripts, and the dependencies, pinned
package-lock.json  the exact version of every package; Shipyard installs from it
tsconfig.json      TypeScript settings: compiles src/ to dist/, with decorators on
.gitignore         keeps node_modules, dist and local uploads out of git
```

A real Nest project splits the controller and module into their own files
and puts the database behind a provider (`nest new` does the first); plain
modules keep this example short.

## What Shipyard needs

- `build` and `start` scripts in `package.json`: Railpack runs
  `npm run build` (tsc) once, then `npm start` (`node dist/main.js`).
- The lock file committed.
- Listen on `process.env.PORT` and on `0.0.0.0` (not `localhost`): the
  router reaches the app from outside its container.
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
npm start                       # http://127.0.0.1:3000
node dist/worker.js             # in a second terminal
```

It needs a MySQL or MariaDB server:
`export DATABASE_URL=mysql://user:password@127.0.0.1:3306/app` first.
Without `REDIS_URL` the visit counter is off, and uploads go to `./data`.
