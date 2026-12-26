# Vite + React on Shipyard

A minimal Vite + React + TypeScript single-page app. Deploy it with the
**Node.js** runtime. It is a **static site**: Shipyard builds it once and
serves the files in `dist/`. No code of yours runs on the server, so only
part of what a Shipyard project has applies to it.

| A project has | On Shipyard | On a static site |
|---|---|---|
| An HTTPS address, and a deploy on every push | the project's header | Yes: `npm run build` writes `dist/`, and Shipyard serves it |
| Your own variables | Variables | At build only: `VITE_GREETING`, read in `src/main.tsx` |
| Roll back | Deployments | Yes |
| A database (MariaDB) | Overview, Open in Adminer | No: see The database |
| Files kept across deploys | Overview | No: see Saving files |
| A health check path | Settings > Health check | No |
| A command, run once | Logs > Run a command | No: nothing of yours runs on the server |
| A command on a schedule | Tasks > Scheduled tasks | No |
| A background worker | Tasks > Background worker | No |
| Redis | Settings > Redis | No |

For the rows that say No, add a server project (the Express, NestJS or
Next.js example shows each one) and call it from this app with `fetch`.

## Try it

1. **Deploy on push.** Change the heading in `src/main.tsx` or the title in
   `index.html`, commit and push. The new site is served once it has built.
2. **Variables.** Add `VITE_GREETING=Halo!` in Variables, Save, then
   **Redeploy**. Vite writes the value into the JavaScript while it builds,
   so a Restart is not enough.
3. **A broken build.** A type error fails `tsc -b`, so the build fails and
   never replaces the version that runs. Deployments lists every build,
   with Roll back on the last three.

Everything named `VITE_*` ends up in the JavaScript every visitor
downloads. Never put a password, token or key in one.

## The database

A static site runs only in the visitor's browser, so it **can't reach the
database**: the credentials would have to be in the page for everyone to
read. Put the queries in a server (the Express, NestJS or Next.js example)
and call it from the React app with `fetch`.

## Saving files

Nor can it keep files: there is no server to send an upload to. Each
Shipyard project has its own disk, kept across deploys
(`SHIPYARD_FILES_DIR`), but only a server can write to it. Upload to a
server (the Express, NestJS and Next.js examples each have a `/files`
page) and link to what it saved.

## Files

```
index.html         the page Vite starts from; loads src/main.tsx
src/main.tsx       the React app; reads VITE_GREETING
src/vite-env.d.ts  the types of import.meta.env
package.json       the build script (tsc -b && vite build); every package, pinned
package-lock.json  the exact version of every package; Shipyard installs from it
tsconfig.json      TypeScript settings (tsc checks types during the build)
vite.config.ts     Vite settings: the React plugin
.gitignore         keeps node_modules, dist and tsc's cache out of git
```

## What Shipyard needs

- A `build` script (`tsc -b && vite build`) that writes the site to
  `dist/`; Shipyard serves it. No `start` script: nothing runs on the server.
- The lock file committed.
- Node version: the current LTS unless `package.json` has `engines.node` or
  the repository has `.nvmrc` / `.node-version` (22, 24 or 26).

## Run it locally

```bash
npm ci
npx vite                   # dev server at http://127.0.0.1:5173
npm run build && npx vite preview    # the built site, as Shipyard serves it
VITE_GREETING='Halo!' npm run build  # the greeting is fixed at build time
```
