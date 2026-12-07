# Shipyard examples

Small, working apps that show how a project for each framework is laid out
so it deploys on Shipyard. Each example is its own branch, with only that
example in it, and a README that explains its files and what Shipyard needs.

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

Every example serves `/` and runs one query on the project's database: at
`/db` (HTTP 200 only if the query worked), or on the page itself for
Streamlit. Vite is a static site, so it has no database of its own.

Every example with a server also keeps uploads across deploys, at `/files`
(Streamlit: an uploader on the page). Shipyard rebuilds the app from git on
every deploy, so only one folder keeps what the app writes: the project's
own disk, 1 GiB and backed up daily, at `SHIPYARD_FILES_DIR` (`/data`;
`storage/app` for Laravel, so `Storage::` saves there). Each README's
*Files kept across deploys* says how its framework uses it.

## Use one

1. On GitHub, switch to the example's branch, then **Code > Download ZIP**.
2. Unzip it into a new folder, and push that folder to a repository of your
   own (the files at the root of the repository, not in a subfolder).
3. On Shipyard, create a project from your repository and choose the runtime
   in the table above.
4. When the deploy finishes, open the app's address, and `/db` (Streamlit:
   the page) to check the database is reachable.

Then change the code: every push to your repository can be deployed again
from the project's page.
