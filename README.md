# Streamlit on Shipyard

A minimal Streamlit dashboard (one line chart) that deploys on Shipyard with
the **Python** runtime. The page also runs one query on your project's
database and shows its version, or why it couldn't reach it.

## Files

```
app.py            the dashboard: a script of st. calls (st.title, st.line_chart, ...)
db.py             connects with the DB_* variables Shipyard injects; runs SELECT VERSION()
Procfile          how Shipyard starts it: streamlit run app.py on $PORT and 0.0.0.0
requirements.txt  every package, pinned (streamlit, pandas, pymysql and their dependencies)
.gitignore        keeps __pycache__ and a local .venv out of git
```

## What Shipyard needs

- `requirements.txt` at the root.
- A one-line `Procfile`, because Railpack can't guess how to start Streamlit:
  `web: streamlit run app.py --server.port $PORT --server.address 0.0.0.0 --server.headless true`
- The database: Shipyard sets `DB_HOST`, `DB_PORT`, `DB_DATABASE`,
  `DB_USERNAME`, `DB_PASSWORD` (and `DATABASE_URL`). `db.py` reads them.
- Python version: 3.13 unless you add a `.python-version` file (3.11 to 3.14).

## Run it locally

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
streamlit run app.py            # http://127.0.0.1:8501
```

The database line needs a MySQL or MariaDB server: export the `DB_*`
variables first, or the page says it isn't reachable.
