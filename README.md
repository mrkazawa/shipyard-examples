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

Every example serves `/`, and every one except Vite (a static site, which
can't reach a database) serves `/db`: it runs one query on the project's
database and answers HTTP 200 only if the query worked.

## Use one

1. On GitHub, switch to the example's branch, then **Code > Download ZIP**.
2. Unzip it into a new folder, and push that folder to a repository of your
   own (the files at the root of the repository, not in a subfolder).
3. On Shipyard, create a project from your repository and choose the runtime
   in the table above.
4. When the deploy finishes, open the app's address, then `/db` to check the
   database is reachable.

Then change the code: every push to your repository can be deployed again
from the project's page.
