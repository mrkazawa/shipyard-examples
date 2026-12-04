"""Streamlit on Shipyard: one script, rerun top to bottom on every
interaction. The Procfile starts it with `streamlit run app.py`."""

import pandas as pd
import pymysql
import streamlit as st

from db import database_version

st.title("Streamlit on Shipyard")

try:
    st.success(f"Database reachable: {database_version()}")
except (pymysql.MySQLError, KeyError) as error:  # KeyError: a DB_* variable is missing
    st.error(f"Database not reachable: {error}")

st.line_chart(pd.DataFrame({"requests": [3, 5, 2, 8, 6]}))
