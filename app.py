"""Streamlit on Shipyard: one script, rerun top to bottom on every
interaction. The Procfile starts it with `streamlit run app.py`."""

import pandas as pd
import pymysql
import streamlit as st

import files
from db import database_version

st.title("Streamlit on Shipyard")

try:
    st.success(f"Database reachable: {database_version()}")
except (pymysql.MySQLError, KeyError) as error:  # KeyError: a DB_* variable is missing
    st.error(f"Database not reachable: {error}")

st.line_chart(pd.DataFrame({"requests": [3, 5, 2, 8, 6]}))

st.header("Files on Shipyard")
st.caption(f"Saved in {files.UPLOADS}, on the project's own disk: kept across deploys.")
upload = st.file_uploader("Upload a file")
if upload is not None and upload.size <= files.MAX_UPLOAD_BYTES:
    st.success(f"Saved as {files.save(upload.name, upload.getvalue())}")
elif upload is not None:
    st.error("The file is larger than 10 MiB.")
for name, size in files.saved_files():
    st.download_button(f"{name} ({size} bytes)", (files.UPLOADS / name).read_bytes(), file_name=name, key=name)
