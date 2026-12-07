// Express on Shipyard: `npm start` runs this file. The database comes from
// DATABASE_URL, which Shipyard injects.
const express = require("express");
const mysql = require("mysql2/promise");
const files = require("./files");

const DEFAULT_PORT = 3000;

const app = express();
const pool = mysql.createPool(process.env.DATABASE_URL);

app.get("/", (req, res) => {
  res.send(
    "<h1>Express on Shipyard</h1><p>The database check is at <a href='/db'>/db</a>," +
      " uploads kept across deploys at <a href='/files'>/files</a>.</p>",
  );
});

app.get("/db", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT VERSION() AS version");
    res.json({ ok: true, version: rows[0].version });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.use(files.router);

// 0.0.0.0, not localhost: Shipyard's router reaches the app from outside its container.
app.listen(Number(process.env.PORT) || DEFAULT_PORT, "0.0.0.0");
