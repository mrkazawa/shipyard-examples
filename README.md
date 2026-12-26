# Shipyard examples

One small notes app, written in each framework Shipyard supports. It uses
everything a Shipyard project has, so reading one example shows what your
own app can do there. Each example is its own branch, with only that
example in it and a README that walks through every feature.

| Example | Branch | Shipyard runtime |
|---|---|---|
| Laravel 11 | `laravel` | Laravel (PHP) |
| Django | `django` | Python |
| Flask | `flask` | Python |
| FastAPI | `fastapi` | Python |
| Streamlit (dashboard) | `streamlit` | Python |
| Gradio (AI demo) | `gradio` | Python |
| Plotly Dash (dashboard) | `dash` | Python |
| Express (JavaScript) | `express` | Node.js |
| NestJS (TypeScript) | `nestjs` | Node.js |
| Next.js (App Router, TypeScript) | `nextjs` | Node.js |
| Vite + React (static site) | `vite` | Node.js |

## What every example shows

| A project has | In the example |
|---|---|
| An HTTPS address, and a deploy on every push | the app listens on `$PORT` |
| A database (MariaDB) | notes, saved at `/notes`; `/db` checks the connection |
| Files kept across deploys | uploads at `/files`, saved in `SHIPYARD_FILES_DIR` |
| Your own variables | `GREETING`, shown on the home page |
| A health check | `/up` |
| Logs, kept 14 days | a line for every note, file and export |
| A command, run once | a seed command that adds sample notes |
| A command on a schedule | a prune command that removes old exports |
| A background worker | writes each queued export to a CSV file |
| Redis | a visit counter on the home page |

Streamlit shows the same on one page instead of routes. Vite is a static
site with no server of its own: its README says which of these it has (a
variable read at build) and where to get the rest.

## Use one

1. On GitHub, switch to the example's branch, then **Code > Download ZIP**.
2. Unzip it into a new folder, and push that folder to a repository of your
   own (the files at the root of the repository, not in a subfolder).
3. On Shipyard, create a project from your repository and choose the runtime
   in the table above.
4. When the deploy finishes, open the app's address and follow *Try each
   one* in the example's README.

Then change the code: every push to your repository can be deployed again
from the project's page.
