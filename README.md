# Express on Shipyard

A small notes app that uses everything a Shipyard project has. Deploy it
with the **Node.js** runtime, then open the file named beside each feature.

| A project has | On Shipyard | In this example |
|---|---|---|
| An HTTPS address, and a deploy on every push | the project's header | `server.js`: `app`, which listens on `$PORT` |
| A database (MariaDB) | Overview, Open in Adminer | `db.js`; `/notes`, `/db` |
| Files kept across deploys | Overview | `files.js`; `/files` |
| Your own variables | Variables | `GREETING`, read in `server.js` |
| A health check | Settings > Health check | `/up` in `server.js` |
| Logs, kept 14 days | Logs | the `console.log("INFO ...")` lines |
| A command, run once | Logs > Run a command | `node tasks.js seed` |
| A command on a schedule | Tasks > Scheduled tasks | `node tasks.js prune` |
| A background worker | Tasks > Background worker | `node worker.js`; `/exports` |
| Redis | Settings > Redis | `cache.js`: the visit counter on `/` |

## Try each one

After the first deploy, open the app's address. Its home page shows a live
answer from each feature.

1. **Database.** Add a note at `/notes`. Overview > Open in Adminer shows
   it in the `notes` table. The app made the table itself at its start
   (`db.migrate()`).
2. **Files.** Upload one at `/files`, press Redeploy, and it is still
   there: `files.js` saves in `SHIPYARD_FILES_DIR`, the only folder a
   deploy keeps.
3. **Variables.** Add `GREETING=Halo!` in Variables, Save, then Restart.
   The home page says it.
4. **Health check.** Set Settings > Health check to `/up`. Shipyard asks
   that path before a new version takes over, and restarts an app that
   stops answering it, so it does no slow work.
5. **Run a command.** Logs > Run a command: `node tasks.js seed` adds
   three notes and prints what it did.
6. **Worker.** Press Export the notes at `/exports`: it stays `queued`.
   Save `node worker.js` in Tasks > Background worker; within a minute
   the export is `done` and its CSV is on `/files`. The worker's lines
   are in Logs.
7. **Scheduled task.** Tasks > Scheduled tasks: `node tasks.js prune`,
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
| Database | 1 GiB, 20 connections at once; `db.js` keeps a pool of 3 |
| Files disk | 1 GiB; `files.js` takes 10 MiB a file |
| Redis | 96 MB; not backed up |
| Requests | 200 a second, then HTTP 429 |
| A command | 90 seconds; a scheduled task 10 minutes |
| Scheduled tasks | 5, at most once a minute |
| Worker | one command per project |

## Files

```
server.js          the routes: `app = express()`; listens on $PORT, 0.0.0.0
db.js              the database: a small pool from DATABASE_URL, creates the tables
files.js           uploads, saved in SHIPYARD_FILES_DIR
cache.js           Redis through REDIS_URL, when the project has one
worker.js          the background worker: writes each queued export
tasks.js           the commands: seed, prune
pages.js           the HTML of each page
package.json       the start script (node server.js) and the dependencies, pinned
package-lock.json  the exact version of every package; Shipyard installs from it
.gitignore         keeps node_modules and local uploads out of git
```

## What Shipyard needs

- `package.json` with a `start` script, and the lock file committed.
- Listen on `process.env.PORT` and on `0.0.0.0` (not `localhost`): the
  router reaches the app from outside its container.
- TypeScript instead? Add a `build` script (`tsc`), and point `start` at
  the compiled file (`node dist/server.js`).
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
npm start                       # http://127.0.0.1:3000
node worker.js                  # in a second terminal
```

It needs a MySQL or MariaDB server:
`export DATABASE_URL=mysql://user:password@127.0.0.1:3306/app` first.
Without `REDIS_URL` the visit counter is off, and uploads go to `./data`.
