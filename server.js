const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const initSqlJs = require("sql.js");

const app = express();
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
const databasePath =
  process.env.SCAN_DB_PATH || path.join(__dirname, "data", "scans.sqlite");

fs.mkdirSync(path.dirname(path.resolve(databasePath)), { recursive: true });

function formatLocalMinute(date) {
  const pad = (value) => String(value).padStart(2, "0");

  return [
    date.getFullYear(),
    "-",
    pad(date.getMonth() + 1),
    "-",
    pad(date.getDate()),
    " ",
    pad(date.getHours()),
    ":",
    pad(date.getMinutes()),
  ].join("");
}

function readScans(db) {
  const statement = db.prepare(`
    SELECT rowid AS id, serial_no, scanned_at
    FROM scans
    ORDER BY rowid DESC
    LIMIT 100
  `);
  const scans = [];

  while (statement.step()) {
    scans.push(statement.getAsObject());
  }
  statement.free();

  return scans;
}

function persistDatabase(db) {
  fs.writeFileSync(databasePath, Buffer.from(db.export()));
}

function csvCell(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function waitForDrainOrClose(response) {
  return new Promise((resolve) => {
    const done = () => {
      response.off("drain", done);
      response.off("close", done);
      resolve();
    };

    response.once("drain", done);
    response.once("close", done);
  });
}

async function writeScansCsv(db, response) {
  const statement = db.prepare(`
    SELECT serial_no, scanned_at
    FROM scans
    ORDER BY rowid ASC
  `);

  response.set({
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="barcode-scans.csv"',
  });

  try {
    response.write('\uFEFF"Serial Number","Tanggal Scan"\r\n');

    while (statement.step() && !response.destroyed) {
      const [serialNo, scannedAt] = statement.get();
      const line = `${csvCell(serialNo)},${csvCell(scannedAt)}\r\n`;

      if (!response.write(line)) {
        await waitForDrainOrClose(response);
      }
    }

    if (!response.destroyed) {
      response.end();
    }
  } finally {
    statement.free();
  }
}

async function start() {
  const SQL = await initSqlJs({
    locateFile: (file) => path.join(path.dirname(require.resolve("sql.js")), file),
  });
  const db = fs.existsSync(databasePath)
    ? new SQL.Database(fs.readFileSync(databasePath))
    : new SQL.Database();

  db.run(`
    CREATE TABLE IF NOT EXISTS scans (
      serial_no TEXT NOT NULL,
      scanned_at TEXT NOT NULL
    )
  `);

  app.use(express.json({ limit: "4kb" }));
  app.use(express.static(path.join(__dirname, "public")));

  app.get("/api/scans", (request, response) => {
    response.json(readScans(db));
  });

  app.get("/api/scans.csv", (request, response, next) => {
    writeScansCsv(db, response).catch(next);
  });

  app.post("/api/scans", (request, response) => {
    const serialNo =
      typeof request.body?.serialNo === "string" ? request.body.serialNo.trim() : "";

    if (!serialNo) {
      return response.status(400).json({ error: "Barcode tidak boleh kosong." });
    }

    if (serialNo.length > 500) {
      return response.status(400).json({ error: "Barcode terlalu panjang." });
    }

    const scannedAt = formatLocalMinute(new Date());
    db.run("INSERT INTO scans (serial_no, scanned_at) VALUES (?, ?)", [
      serialNo,
      scannedAt,
    ]);
    persistDatabase(db);

    const result = db.exec("SELECT last_insert_rowid() AS id");
    const id = result[0].values[0][0];

    return response.status(201).json({
      id,
      serial_no: serialNo,
      scanned_at: scannedAt,
    });
  });

  app.listen(port, host, () => {
    console.log(`Aplikasi scan berjalan di http://${host}:${port}`);
    console.log(`Database SQLite: ${path.resolve(databasePath)}`);
  });
}

start().catch((error) => {
  console.error("Aplikasi gagal dijalankan:", error);
  process.exitCode = 1;
});
