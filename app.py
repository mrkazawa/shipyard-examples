"""Plotly Dash on Shipyard. The Procfile starts gunicorn with app:server,
the Flask server Dash runs on, so plain Flask routes (like /db) live beside it."""

import pandas as pd
import plotly.express as px
from dash import Dash, dcc, html

from db import database_version

app = Dash(__name__)
server = app.server

frame = pd.DataFrame({"day": [1, 2, 3, 4, 5], "requests": [3, 5, 2, 8, 6]})
app.layout = html.Div(
    [
        html.H1("Plotly Dash on Shipyard"),
        html.P(["The database check is at ", html.A("/db", href="/db"), "."]),
        dcc.Graph(figure=px.line(frame, x="day", y="requests")),
    ]
)


@server.get("/db")
def db():
    return {"ok": True, "version": database_version()}
