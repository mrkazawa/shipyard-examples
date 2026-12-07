# Vite + React on Shipyard

A minimal Vite + React + TypeScript single-page app that deploys on Shipyard
with the **Node.js** runtime. It is a **static site**: Shipyard builds it once
and serves the files in `dist/`. It has only `/`.

## Files

```
index.html         the page Vite starts from; loads src/main.tsx
src/main.tsx       the React app
package.json       the build script (tsc -b && vite build) and the dependencies
package-lock.json  the exact version of every package; Shipyard installs from it
tsconfig.json      TypeScript settings (tsc checks types during the build)
vite.config.ts     Vite settings: the React plugin
.gitignore         keeps node_modules and dist out of git
```

## What Shipyard needs

- A `build` script (`tsc -b && vite build`) that writes the site to
  `dist/`; Shipyard serves it. No `start` script: nothing runs on the server.
- The lock file committed.
- A type error fails the build, and the last good version keeps serving.
- Node version: the current LTS unless `package.json` has `engines.node` or
  the repository has `.nvmrc` / `.node-version` (22, 24 or 26).

## The database

A static site runs only in the visitor's browser, so it **can't reach the
database**: the credentials would have to be in the page for everyone to
read. To use the database, put the queries in a server (Express, NestJS or
Next.js; see those examples) and call it from the React app with `fetch`.

## Saving files

Nor can it keep files: there is no server to send an upload to, only files
served as they were built. Each Shipyard project has its own disk for
uploads, kept across deploys (`SHIPYARD_FILES_DIR`), but only a server can
write to it. Upload to a server (the Express, NestJS or Next.js example
each has a `/files` page) and link to what it saved.

## Run it locally

```bash
npm ci
npx vite                   # dev server at http://127.0.0.1:5173
npm run build && npx vite preview    # the built site, as Shipyard serves it
```
