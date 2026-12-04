# Next.js on Shipyard

A minimal Next.js app (App Router, TypeScript) that deploys on Shipyard with
the **Node.js** runtime. `/` is a short page; `/db` is a route handler
that runs one query on your project's database and answers
`{"ok": true, "version": "..."}` (HTTP 500 if the database can't be reached).

## Files

```
app/layout.tsx     the HTML shell every page shares
app/page.tsx       the / page
app/db/route.ts    GET /db: queries the database through DATABASE_URL, on the server only
package.json       build (next build) and start (next start -p $PORT -H 0.0.0.0) scripts
package-lock.json  the exact version of every package; Shipyard installs from it
tsconfig.json      TypeScript settings Next.js expects
.gitignore         keeps node_modules, .next and next-env.d.ts out of git
```

## What Shipyard needs

- `"build": "next build"`, and a start script that listens on Shipyard's
  port and on every address: `next start -p ${PORT:-3000} -H 0.0.0.0`.
- The lock file committed.
- The database: Shipyard sets `DATABASE_URL` (`mysql://...`), and also the
  `DB_*` variables; `mysql2.createPool(process.env.DATABASE_URL)` is all it takes.
  Read it only in server code (route handlers, server components), and mark
  those `dynamic = "force-dynamic"`: there is no database during the build.
- Node version: the current LTS unless `package.json` has `engines.node` or
  the repository has `.nvmrc` / `.node-version` (22, 24 or 26).

## Run it locally

```bash
npm ci
npm run build
npm start                  # http://127.0.0.1:3000  (or `npx next dev` while editing)
```

`/db` needs a MySQL or MariaDB server:
`export DATABASE_URL=mysql://user:password@127.0.0.1:3306/app` first.
