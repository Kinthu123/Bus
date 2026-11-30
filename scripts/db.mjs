// Database helper: import database/bus_booking.sql and check the result, with no MySQL client needed.
//
//   npm run db:import                     uses .env.local (XAMPP or TiDB, whatever it points at)
//   npm run db:import -- --env .env.tidb  uses another env file (e.g. your TiDB Cloud values)
//   npm run db:check  [-- --env <file>]   checks tables, seed data, constraints, and Bangkok time
//
// WARNING: import drops and recreates the bus_booking database. The password is never printed.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const mode = args[0];
const envFlag = args.indexOf("--env");
const envFile = path.resolve(root, envFlag >= 0 ? args[envFlag + 1] : ".env.local");

if (!["import", "check"].includes(mode)) {
  console.log("Usage: node scripts/db.mjs <import|check> [--env <file>]");
  process.exit(1);
}
if (!fs.existsSync(envFile)) {
  console.error(`Env file not found: ${envFile}. Copy .env.example to .env.local and fill it in.`);
  process.exit(1);
}

const env = Object.fromEntries(
  fs
    .readFileSync(envFile, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.includes("=") && !line.trim().startsWith("#"))
    .map((line) => {
      const i = line.indexOf("=");
      return [
        line.slice(0, i).trim(),
        line
          .slice(i + 1)
          .trim()
          .replace(/^["']|["']$/g, ""),
      ];
    }),
);
const missing = ["DB_HOST", "DB_PORT", "DB_USERNAME", "DB_DATABASE"].filter((k) => !env[k]);
if (missing.length) {
  console.error(`Missing in ${path.basename(envFile)}: ${missing.join(", ")}`);
  process.exit(1);
}

const ssl = env.DB_SSL === "true";
const connection = {
  host: env.DB_HOST,
  port: Number(env.DB_PORT),
  user: env.DB_USERNAME,
  password: env.DB_PASSWORD ?? "",
  ssl: ssl ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
  dateStrings: true,
  connectTimeout: 20000,
};
console.log(
  `Using ${path.basename(envFile)}: ${env.DB_HOST}:${env.DB_PORT}, user ${env.DB_USERNAME}, ` +
    `password ${env.DB_PASSWORD ? "set" : "empty"}, TLS ${ssl ? "on" : "off"}`,
);

const fail = (message) => {
  console.error(`✗ ${message}`);
  process.exitCode = 1;
};
const pass = (message) => console.log(`✓ ${message}`);
const expect = (ok, good, bad) => (ok ? pass(good) : fail(bad));

try {
  if (mode === "import") {
    const conn = await mysql.createConnection({ ...connection, multipleStatements: true });
    await conn.query(fs.readFileSync(path.join(root, "database", "bus_booking.sql"), "utf8"));
    await conn.end();
    pass("Imported database/bus_booking.sql");
  }

  const db = await mysql.createConnection({ ...connection, database: env.DB_DATABASE });
  await db.query("SET time_zone = '+07:00'");
  const q = async (sql) => (await db.query(sql))[0];

  const [{ v }] = await q("SELECT VERSION() AS v");
  const cipher = (await q("SHOW STATUS LIKE 'Ssl_cipher'"))[0]?.Value;
  pass(`Connected to ${v}${cipher ? `, TLS ${cipher}` : ""}`);
  if (ssl && !cipher) fail("DB_SSL=true but the connection is not encrypted");

  const tables = (await q("SHOW TABLES"))
    .map((r) => Object.values(r)[0])
    .sort()
    .join(", ");
  expect(
    tables === "bookings, buses, routes, schedules, tickets, users",
    `Tables: ${tables}`,
    `Unexpected tables: ${tables || "(none)"}. Run npm run db:import`,
  );

  const [c] = await q(`SELECT (SELECT COUNT(*) FROM users) users, (SELECT COUNT(*) FROM buses) buses,
      (SELECT COUNT(*) FROM routes) routes, (SELECT COUNT(*) FROM schedules WHERE departure_at > NOW()) upcoming,
      (SELECT COUNT(*) FROM bookings) bookings, (SELECT COUNT(*) FROM tickets) tickets`);
  const counts = Object.fromEntries(Object.entries(c).map(([k, n]) => [k, Number(n)]));
  pass(`Rows: ${JSON.stringify(counts)}`);
  if (counts.upcoming === 0)
    fail("No upcoming trips: the seed dates have passed. Run npm run db:import again.");

  const users = await q("SELECT email, role, LEFT(password_hash, 4) AS h FROM users ORDER BY id");
  expect(
    users.every((u) => u.h.startsWith("$2")),
    `Users (bcrypt hashed): ${users.map((u) => `${u.email} (${u.role})`).join(", ")}`,
    "Some passwords are not bcrypt hashes",
  );

  try {
    await q(
      "INSERT INTO bookings (schedule_id, seat_number, customer_name, customer_phone, fare_paid, seller_id) VALUES (1, 1, 'x', '1', 1, 2)",
    );
    fail("Double booking was accepted (unique key missing)");
  } catch (e) {
    expect(e.errno === 1062, "Double booking blocked (unique seat key)", `Unexpected error: ${e.message}`);
  }
  try {
    await q("DELETE FROM buses WHERE id = 1");
    fail("Deleting a used bus was accepted (foreign key missing)");
  } catch (e) {
    expect(e.errno === 1451, "Deleting a used bus blocked (foreign key)", `Unexpected error: ${e.message}`);
  }

  const [t] = await q("SELECT DATE_FORMAT(NOW(), '%Y-%m-%d %H:%i') AS now_db");
  const bangkok = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
  expect(
    t.now_db === bangkok,
    `Bangkok time: ${t.now_db}`,
    `Clock mismatch: DB ${t.now_db}, Bangkok ${bangkok}`,
  );

  await db.end();
  console.log(process.exitCode ? "\nSome checks failed (see ✗ above)." : "\nAll database checks passed.");
} catch (error) {
  console.error(`✗ ${error.code ?? ""} ${error.message}`.replace(env.DB_PASSWORD || "\u0000", "<password>"));
  if (error.code === "ER_ACCESS_DENIED_ERROR") console.error("  Check DB_USERNAME and DB_PASSWORD.");
  if (error.code === "ECONNREFUSED") console.error("  Is MySQL running? (XAMPP: start MySQL Database.)");
  if (error.code === "ENOTFOUND") console.error("  Check DB_HOST.");
  if (error.code === "ER_BAD_DB_ERROR")
    console.error("  The database does not exist yet. Run: npm run db:import");
  process.exit(1);
}
