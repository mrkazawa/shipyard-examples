# NestJS on Shipyard

A minimal NestJS app (TypeScript) that deploys on Shipyard with the
**Node.js** runtime. `/` is a short page; `/db` runs one query on your
project's database and answers `{"ok": true, "version": "..."}` (HTTP 500 if
the database can't be reached).

## Files

```
src/main.ts        the controller (/ and /db), the module, and the start; listens on $PORT, 0.0.0.0
src/files.ts       /files: uploads kept across deploys, saved in SHIPYARD_FILES_DIR
package.json       build (tsc) and start (node dist/main.js) scripts, and the dependencies
package-lock.json  the exact version of every package; Shipyard installs from it
tsconfig.json      TypeScript settings: compiles src/ to dist/, with decorators on
.gitignore         keeps node_modules and dist out of git
```

A real Nest project splits the controller and module into their own files
(`nest new` does); one file keeps this example short.

## What Shipyard needs

- `build` and `start` scripts in `package.json`: Railpack runs
  `npm run build` (tsc) once, then `npm start` (`node dist/main.js`).
- The lock file committed.
- Listen on `process.env.PORT` and on `0.0.0.0` (not `localhost`).
- The database: Shipyard sets `DATABASE_URL` (`mysql://...`), and also the
  `DB_*` variables; `mysql2.createPool(process.env.DATABASE_URL)` is all it takes.
- Node version: the current LTS unless `package.json` has `engines.node` or
  the repository has `.nvmrc` / `.node-version` (22, 24 or 26).

## Files kept across deploys

Shipyard rebuilds the app from git on every deploy, so a file it writes
anywhere in its own folder is gone at the next one. Each project has its
own disk for files that must stay (uploads, generated PDFs): Shipyard
mounts it at the folder in `SHIPYARD_FILES_DIR` (`/data`), 1 GiB by
default, backed up daily. `src/files.ts` saves there, under `uploads/`, and
falls back to `./data` when run locally.

`/files` (`FilesController`) shows an upload form and the files saved so far; `/files/<name>` downloads one. The form upload is read by `FileInterceptor`, which comes with `@nestjs/platform-express`.

## Run it locally

```bash
npm ci
npm run build
npm start                  # http://127.0.0.1:3000
```

`/db` needs a MySQL or MariaDB server:
`export DATABASE_URL=mysql://user:password@127.0.0.1:3306/app` first.
