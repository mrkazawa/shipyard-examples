# Express on Shipyard

A minimal Express app (JavaScript) that deploys on Shipyard with the
**Node.js** runtime. `/` is a short page; `/db` runs one query on your
project's database and answers `{"ok": true, "version": "..."}` (HTTP 500 if
the database can't be reached).

## Files

```
server.js          the app: the / and /db routes; listens on $PORT, 0.0.0.0
files.js           /files: uploads kept across deploys, saved in SHIPYARD_FILES_DIR
package.json       the start script (node server.js) and the dependencies, pinned
package-lock.json  the exact version of every package; Shipyard installs from it
.gitignore         keeps node_modules out of git
```

## What Shipyard needs

- `package.json` with a `start` script, and the lock file committed.
- Listen on `process.env.PORT` and on `0.0.0.0` (not `localhost`): the
  router reaches the app from outside its container.
- The database: Shipyard sets `DATABASE_URL` (`mysql://...`), and also the
  `DB_*` variables; `mysql2.createPool(process.env.DATABASE_URL)` is all it takes.
- TypeScript instead? Add a `build` script (`tsc`), and point `start` at
  the compiled file (`node dist/server.js`).
- Node version: the current LTS unless `package.json` has `engines.node` or
  the repository has `.nvmrc` / `.node-version` (22, 24 or 26).

## Files kept across deploys

Shipyard rebuilds the app from git on every deploy, so a file it writes
anywhere in its own folder is gone at the next one. Each project has its
own disk for files that must stay (uploads, generated PDFs): Shipyard
mounts it at the folder in `SHIPYARD_FILES_DIR` (`/data`), 1 GiB by
default, backed up daily. `files.js` saves there, under `uploads/`, and
falls back to `./data` when run locally.

`/files` shows an upload form and the files saved so far; `/files/<name>` downloads one. The form upload is read by `multer`.

## Run it locally

```bash
npm ci
npm start                  # http://127.0.0.1:3000
```

`/db` needs a MySQL or MariaDB server:
`export DATABASE_URL=mysql://user:password@127.0.0.1:3306/app` first.
